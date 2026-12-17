/**
 * 【選場次頁】
 * 
 * 1.
 * if 【活動頁】
 *  ->自動點擊[立即購票]，展開【選場次頁】
 * endif
 * 
 * 2.
 * 將[優先場次]字放大，背景變黃色
 * 
 * 3.
 * if [自動選場次]開啟
 *  if 有對應[優先場次]的場次
 *    ->自動選[優先場次]
 *  else if [只選[優先場次]]關閉
 *    ->自動選[第一個場次]
 *  endif
 * 
 *  if 無可選擇的場次(優先場次、第一個場次)
 *    if [無場次自動重整]開啟
*       if 【活動頁】
 *        ->自動點擊[立即購票]，展開【選場次頁】
 *      else
 *        ->自動重整
 *      endif
 *    else
 *      if 【活動頁】
 *        ->提示無可選擇的場次，確認後點擊[立即購票]，展開【選場次頁】
 *      else
 *        ->提示無可選擇的場次，確認後重整
 *      endif
 *    endif
 *   endif
 * endif
 */
intervalTime      = 100;
areaListSelector  = '#gameList';

const isGamePage        = window.location.pathname.includes('game');
const gamePath          = window.location.pathname.replace("/detail/", "/game/");
const buyTicketsNowBtn  = $(`a[href="${gamePath}"]`);
let eventsContainer     = isGamePage ? $('#game-container>.container>.gamelist') : $('#gameListContainer'),
  waitGameListOpen, waitEventStart;

async function loadSessionList(){
  if(!isLoggedIn()){
    alert('您尚未登入。');
  }
  if(!isGamePage){
    await $(`${areaListSelector} tbody>tr`).remove();
    if(buyTicketsNowBtn.length){
      await simulateMouseEvent(buyTicketsNowBtn, 'click');
    }
  }
  waitGameListOpen = setInterval(() => {
    if (!$(`${areaListSelector} tbody>tr`).length) {
      return;
    }
    eventsContainer = $(areaListSelector).length ? $(areaListSelector).parent() : eventsContainer;
    clearInterval(waitGameListOpen);

    chrome.storage.sync.get([
      "autoRefreshWhenEventStart",
      "eventTime",
      "noSessionAutoRefresh",
      "autoChooseSession",
      "onlyChoosePrioritySession",
      "prioritySessionList"
    ], async function (result) {
      const autoRefreshWhenEventStart = result.autoRefreshWhenEventStart || false;
      const eventTime                 = result.eventTime || '';
      const noSessionAutoRefresh      = result.noSessionAutoRefresh || false;
      const autoChooseSession         = result.autoChooseSession || false;
      const onlyChoosePrioritySession = result.onlyChoosePrioritySession || false;
      const prioritySessionList       = result.prioritySessionList || [];
      let chooseFirstSession          = true;
      let anyChooseSession            = false;

      const eventStart = await checkEventStart(eventTime);
      if(!eventStart && autoRefreshWhenEventStart){
        countDownTime(eventsContainer, areaListSelector, eventTime, loadSessionList);
      }
      const blockChooseSession = autoChooseSession && autoRefreshWhenEventStart && !!eventTime && !eventStart;
      const runChooseSession = autoRefreshWhenEventStart && !!eventTime && eventStart;

      if (prioritySessionList.length) {
        for await (const prioritySession of prioritySessionList) {
          for await (const area of $(`${areaListSelector} tbody>tr`)) {
            const includesSessionTime         = !prioritySession.time || includesText($(area).find('td:nth-of-type(1)').text(), prioritySession.time);
            const includesSessionName         = !prioritySession.name || includesText($(area).find('td:nth-of-type(2)').text(), prioritySession.name);
            const includesSessionPlace        = !prioritySession.place || includesText($(area).find('td:nth-of-type(3)').text(), prioritySession.place);
            const prioritySessionTargetButton = $(area).find('td:nth-of-type(4)>button');
            const includesAny = includesSessionTime && includesSessionName && includesSessionPlace;
            if(includesAny){
              $(area)
                .css('font-size', 'larger')
                .css('background-color', 'yellow');
            }
            if(!prioritySessionTargetButton.length || !includesAny || anyChooseSession){
              continue;
            }
            chooseFirstSession  = false;
            anyChooseSession    = true;
            if((autoChooseSession || runChooseSession) && !blockChooseSession){
              simulateMouseEvent(prioritySessionTargetButton, 'click');
            }
          }
        }
      }

      if (chooseFirstSession) {
        const firstSessionButton = $(`${areaListSelector} tr>td>button:first`);
        if (firstSessionButton.length){
          if (!onlyChoosePrioritySession && (autoChooseSession || runChooseSession) && !blockChooseSession) {
            simulateMouseEvent(firstSessionButton, 'click');
          }
          anyChooseSession = true;
        }
      }

      if (!anyChooseSession) {
        if(noSessionAutoRefresh || confirm("無可選擇的場次，是否重新整理頁面？")){
          if(isGamePage || !$(areaListSelector).length){
            location.reload();
          }else{
            await loadSessionList();
          }
        }
      }
    });
  }, intervalTime);
}

function isLoggedIn() {
  return $('.account-login>#accountFunc').length;
}

loadSessionList();