/**
 * 【選擇票種、數量】
 * 
 * 1.
 * 將[優先票種]字放大，背景變黃色
 * 
 * 2.
 * if [自動選票]開啟
 *  if 有對應[優先票種]的區域
 *    if 有任一[對應區域[剩餘票數]>=選擇的【張數(預設2)】]
 *      ->自動選第一個[對應的[優先票種]]
 *    else if [低於【張數(預設2)】依然自動選票]開啟 && 有任一[對應區域[剩餘票數]>=1]
 *      ->自動選第一個[對應的[優先票種]]
 *    endif
 *  else if [只選[優先票種]]關閉
 *    if 有任一[對應區域[剩餘票數]>=選擇的【張數(預設2)】]
 *      ->自動選第一個[對應的[票種]]
 *    else if [低於【張數(預設2)】依然自動選票]開啟 && 有任一[對應區域[剩餘票數]>=1]
 *      ->自動選第一個[對應的[票種]]
 *    endif
 *  endif
 * endif
 * (檢查[剩餘票數]方式)
 * for [票種] in [區域]
 *  自動點擊[+]*【張數(預設2)】
 *  if [剩餘票數]不足(點擊後數量<【張數(預設2)】)
 *   自動點擊[-]歸零，再進行下一個[票種]的檢查
 *  else
 *    break
 *  endif
 * endfor
 * 
 * 3.
 * if 無可選擇的區域
 *  if [無票自動重整]開啟
 *    ->自動[更新票數]
 *  endif
 * endif
 * 
 * 4.
 * 【需手動】送出
 */

document.addEventListener('click', async function (event) {
  const button = event.target.closest('button, .v-btn__content');
  if (button && button.querySelector('.mdi-refresh')) {
    await refresh();
  }
}, true);

async function refresh() {
  const refreshBtn = $('button:has(.mdi-refresh)');
  const nextBtn = $('.nextBtn');
  chrome.storage.sync.get([
    "autoRefreshWhenEventStart",
    "eventTime",
    "noTicketAutoHide",
    "noTicketAutoRefresh",
    "autoChooseTicket",
    "onlyChoosePriorityTicket",
    "autoChooseTicketWhenLower",
    "priorityTicketList",
    "numberOfTickets",
    "autoSubmitIfMatched",
  ], async function (result) {
    const autoRefreshWhenEventStart = result.autoRefreshWhenEventStart || false;
    const eventTime                 = result.eventTime || '';
    const noTicketAutoHide          = result.noTicketAutoHide || false;
    const noTicketAutoRefresh       = result.noTicketAutoRefresh || false;
    const autoChooseTicket          = result.autoChooseTicket || false;
    const onlyChoosePriorityTicket  = result.onlyChoosePriorityTicket || false;
    const autoChooseTicketWhenLower = result.autoChooseTicketWhenLower || false;
    const priorityTicketList        = result.priorityTicketList ? result.priorityTicketList.split("\n") : [];
    const numberOfTickets           = result.numberOfTickets || 2;
    const autoSubmitIfMatched       = result.autoSubmitIfMatched || false;
    const soldOutArea               = $(areaListSelector+':has(.soldout)');
    const notSoldOutArea            = $(areaListSelector+':not(:has(.soldout))');

    if(noTicketAutoHide){
      soldOutArea.hide();
    }

    const eventStart = await checkEventStart(eventTime);
    if(!eventStart && autoRefreshWhenEventStart){
      countDownTime($('.container:has(.nextBtn)'), areaListSelector, eventTime, refresh);
    }
    const blockChooseSession = noTicketAutoRefresh && autoRefreshWhenEventStart && !!eventTime && !eventStart;
    const runChooseSession = autoRefreshWhenEventStart && !!eventTime && eventStart;

    $(notSoldOutArea)
      .css('font-size', '')
      .css('background-color', '');

    if(notSoldOutArea.length === 0){
      if((noTicketAutoRefresh || runChooseSession) && !blockChooseSession){
        await simulateMouseEvent(refreshBtn, 'click');
        await waitForElement(
          'button:has(.mdi-refresh)',
          document,
          element => !element.disabled
        );
        await refresh();
      }
      return;
    }
    let targetTicket = await getTicket(priorityTicketList, numberOfTickets, autoChooseTicket, onlyChoosePriorityTicket, autoChooseTicketWhenLower);
    if(autoSubmitIfMatched && targetTicket){
      await simulateMouseEvent(nextBtn, 'click');
    }
  });
}

async function getTicket(priorityTicketList, numberOfTickets, autoChooseTicket, onlyChoosePriorityTicket, autoChooseTicketWhenLower) {
  await waitForElement(
    'button:has(.mdi-refresh)',
    document,
    element => !element.disabled
  );

  // 一次取得所有排序後的票種
  const allTickets = getSortedTickets();

  // 先檢查優先票種
  let targetTicket = await getListAbleTicket(
    priorityTicketList,
    allTickets,
    numberOfTickets,
    autoChooseTicket,
    false
  );

  // 優先票種允許不足指定張數
  if (autoChooseTicketWhenLower && !targetTicket) {
    targetTicket = await getListAbleTicket(
      priorityTicketList,
      allTickets,
      numberOfTickets,
      autoChooseTicket,
      true
    );
  }

  if (!onlyChoosePriorityTicket) {
    // 一般票種
    if (!targetTicket) {
      targetTicket = await getAbleTicket(
        allTickets,
        numberOfTickets,
        autoChooseTicket,
        false
      );
    }

    // 一般票種允許不足指定張數
    if (autoChooseTicketWhenLower && !targetTicket) {
      targetTicket = await getAbleTicket(
        allTickets,
        numberOfTickets,
        autoChooseTicket,
        true
      );
    }
  }

  return targetTicket;
}

/**
 * 取得所有票種並排序
 *
 * 排序規則：
 * 1. 熱賣中優先
 * 2. 剩餘票數由多至少
 * 3. 數量相同維持原始順序
 *
 * 熱賣中不檢查剩餘票數
 */
function getSortedTickets() {
  const tickets = [];

  $(areaListSelector + ':not(.soldout)').each(function(index) {
    const area = $(this);

    const ticket_name = area.find('.col-8')
      .contents()
      .filter(function() {
        return this.nodeType === 3 && $.trim(this.nodeValue) !== '';
      })
      .first()
      .text().trim();

    const ticket_price = area.find('.text-right').text().trim();

    const ticket_isHot = area.find('.v-chip>.v-chip__content').filter(function() {
      return $(this).text().trim() === '熱賣中';
    }).length > 0;

    const ticket_remaining = getNumber(area.find('small').text().trim());

    // 排除沒有票的區域（熱賣中除外）
    if (!ticket_isHot && ticket_remaining < 1) {
      return;
    }

    tickets.push({
      element: this,
      name: ticket_name,
      price: ticket_price,
      isHot: ticket_isHot,
      remaining: ticket_remaining,
      index: index
    });
  });

  tickets.sort((a, b) => {
    // 熱賣中優先
    if (a.isHot !== b.isHot) {
      return Number(b.isHot) - Number(a.isHot);
    }

    // 剩餘票數由多至少
    if (a.remaining !== b.remaining) {
      return b.remaining - a.remaining;
    }

    // 維持原始順序
    return a.index - b.index;
  });

  return tickets;
}

/**
 * overChooseTicket:false，優先票種(未超過[選擇的票數])
 * overChooseTicket:true ，優先票種(可超過[選擇的票數])
 */
async function getListAbleTicket(priorityTicketList, allTickets, numberOfTickets, autoChooseTicket, overChooseTicket) {
  if (!priorityTicketList.length) {
    return false;
  }

  for (const priorityTicket of priorityTicketList) {

    // 從已排序的清單篩選優先票種
    const tickets = allTickets.filter(ticket =>
      includesText(ticket.name, priorityTicket) ||
      includesText(ticket.price, priorityTicket)
    );

    for (const ticket of tickets) {
      if (!ticket.isHot &&
          ticket.remaining < (overChooseTicket ? 1 : numberOfTickets)) {
        continue;
      }

      $(ticket.element)
        .css('font-size', 'larger')
        .css('background-color', 'yellow');

      if (!autoChooseTicket) {
        continue;
      }

      ticket.element.setAttribute('tabindex', '-1');
      ticket.element.focus();

      const setStatus = await setQuantity(
        ticket.element,
        numberOfTickets,
        overChooseTicket
      );

      if (setStatus) {
        return true;
      }
    }
  }

  return false;
}

/**
 * overChooseTicket:false，第一個可選擇票種(未超過[選擇的票數])
 * overChooseTicket:true ，第一個可選擇票種(可超過[選擇的票數])
 */
async function getAbleTicket(allTickets, numberOfTickets, autoChooseTicket, overChooseTicket) {
  if (!autoChooseTicket) {
    return false;
  }

  for (const ticket of allTickets) {

    if (!ticket.isHot &&
        ticket.remaining < (overChooseTicket ? 1 : numberOfTickets)) {
      continue;
    }

    ticket.element.setAttribute('tabindex', '-1');
    ticket.element.focus();

    const setStatus = await setQuantity(
      ticket.element,
      numberOfTickets,
      overChooseTicket
    );

    if (setStatus) {
      return true;
    }
  }

  return false;
}

/**
 * 選票數
 */
async function setQuantity(targetTicket, numberOfTickets, overChooseTicket) {
  await simulateMouseEvent($(targetTicket).children('button'), 'click');
  const panelContent = await waitForElement(
    '.v-expansion-panel-content',
    $(targetTicket)[0]
  );
  const ticketQuantityView      = $(panelContent).find('.count-button>div');
  const ticketQuantityMinusBtn  = $(panelContent).find('.count-button>button:first');
  const ticketQuantityPlusBtn   = $(panelContent).find('.count-button>button:nth-of-type(2)');
  const ticket_remaining        = ticketQuantityPlusBtn.attr('data-count');
  let setStatus                 = false;
  numberOfTickets               = numberOfTickets*1;
  if(ticket_remaining < numberOfTickets){
    return false;
  }
  for (let i=0; i<numberOfTickets; i++) {
    await simulateMouseEvent(ticketQuantityPlusBtn, 'click');
  }
  const ticketQuantity = getNumber(ticketQuantityView.text());
  if(!overChooseTicket){
    if(ticketQuantity < numberOfTickets){
      const ticketMinusQuantity = ticketQuantity;
      for (let i=0; i<ticketMinusQuantity; i++) {
        await simulateMouseEvent(ticketQuantityMinusBtn, 'click');
      }
    } else if(ticketQuantity == numberOfTickets){
      setStatus = true;
    }
  }else if(ticketQuantity>0){
    setStatus = true;
  }
  return setStatus;
}

let waitPriceGroup = null;
function initOrderPage(){
  if (waitPriceGroup) {
    clearInterval(waitPriceGroup);
    waitPriceGroup = null;
  }
  waitPriceGroup = setInterval(() => {
    const seatsArea = $(areaListSelector);
    if(seatsArea.length < 1){
      return;
    }
    clearInterval(waitPriceGroup);
    waitPriceGroup = null;
    refresh();
  }, intervalTime);
}