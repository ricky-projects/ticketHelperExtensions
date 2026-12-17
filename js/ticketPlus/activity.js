/**
 * 【活動頁】
 * 
 * 1.
 * 將[優先場次]字放大，背景變黃色
 * 
 * 2.
 * if [自動選場次]開啟
 *  if 有對應[優先場次]的場次
 *    ->自動選[優先場次]
 *  else if [只選[優先場次]]關閉
 *    ->自動選[第一個場次]
 *  endif
 * 
 *  if 無可選擇的場次(優先場次、第一個場次)
 *    if [無場次自動重整]開啟
 *      ->自動重整
 *    else
 *      ->提示無可選擇的場次，確認後重整
 *    endif
 *   endif
 * endif
 */
let eventsContainer;
let waitEventStart;

async function loadSessionList(){
  chrome.storage.sync.get([
    "autoRefreshWhenEventStart",
    "eventTime",
    "noSessionAutoRefresh",
    "autoChooseSession",
    "onlyChoosePrioritySession",
    "prioritySessionList"
  ], async function (result) {
    eventsContainer                 = $('.sesstion-item').parent();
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
        for await (const area of $(areaListSelector)) {
          const areaItems                   = $(area).children('div:first').children('div:first').children('div');
          const includesSessionName         = !prioritySession.name || includesText(areaItems.eq(0).text(), prioritySession.name);
          const includesSessionTime         = !prioritySession.time || includesText(areaItems.eq(1).text(), prioritySession.time);
          const includesSessionPlace        = !prioritySession.place || includesText(areaItems.eq(3).text(), prioritySession.place);
          const prioritySessionTargetButton = $(area).children('div:nth-of-type(2)').find('div>button');
          const includesAny = includesSessionName && includesSessionTime && includesSessionPlace;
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
            await simulateMouseEvent(prioritySessionTargetButton, 'click');
          }
        }
      }
    }

    if (chooseFirstSession) {
      const firstSessionButton = $(`${areaListSelector} button:has(.v-btn__content):first`);
      if (firstSessionButton.length) {
        if (!onlyChoosePrioritySession && (autoChooseSession || runChooseSession) && !blockChooseSession) {
          await simulateMouseEvent(firstSessionButton, 'click');
        }
        anyChooseSession = true;
      }
    }

    if (!anyChooseSession) {
      if (noSessionAutoRefresh || confirm("無可選擇的場次，是否重新整理頁面？")) {
        location.reload();
      }
    }
  });
}

let waitSession = null;
function initActivityPage(){
  if (waitSession) {
    clearInterval(waitSession);
    waitSession = null;
  }
  waitSession = setInterval(() => {
    const sessionLeft   = $(areaListSelector+':first').children('div:first');
    const sessionRight  = $(areaListSelector+':first').children('div:nth-of-type(2)');
    if(
      sessionLeft.length<1
      || !sessionLeft.text()
      || sessionLeft.text().includes('Loading...')
      || (sessionRight.find('div>button').length<1 && !sessionRight.text())
    ){
      return;
    }
    clearInterval(waitSession);
    loadSessionList();
  }, intervalTime);
}