/**
 * 【首頁】
 * 
 * 1.
 * if [自動選活動]開啟
 *  if 有對應[活動代碼]的活動
 *    ->自動選活動
 *  else
 *    ->提示無符合[活動代碼]的活動
 *  endif
 * endif
 */
let waitEventSrc = null;
function initIndexPage(){
  if (waitEventSrc) {
    clearInterval(waitEventSrc);
    waitEventSrc = null;
  }
  
  waitEventSrc = setInterval(() => {
    const eventSrc = $('#splide01-list img');
    if(eventSrc.length < 1){
      return;
    }
    clearInterval(waitEventSrc);
    chrome.storage.sync.get([
      "eventCode",
      "autoChooseEvent"
    ], async function (result) {
      const autoChooseEvent = result.autoChooseEvent || false;
      const eventCode       = result.eventCode || '';
      const eventUrl        = `/activity/${eventCode}`;

      if(!autoChooseEvent)
        return;
      if(eventCode){
        if($(`div[style*='${eventCode}']`).length || $(`#splide01-list img[src*="${eventCode}"]`).length){
          window.location.href = `${window.location.origin}${eventUrl}`;
        }else{
          alert(`【搶票小幫手】無符合[活動代碼:${eventCode}]的活動`);
        }
      }
    });
  }, intervalTime);
}