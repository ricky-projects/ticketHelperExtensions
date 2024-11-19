/**
 * 優先購代碼
 */
const checkCodeObj = $('input[name="checkCode"]');
chrome.storage.sync.get(["checkCode"], async function (result) {
  const checkCode = result.checkCode || "";
  if (checkCodeObj.length) {    
    await simulateMouseEvent(checkCodeObj, 'click');
    await simulateEvent(checkCodeObj, 'focus');
    checkCodeObj.val(checkCode);
    await simulateEvent(checkCodeObj, 'input');
    await simulateEvent(checkCodeObj, 'change');
    await simulateEvent(checkCodeObj, 'blur');
    await simulateEvent(checkCodeObj, 'select');
  }
});