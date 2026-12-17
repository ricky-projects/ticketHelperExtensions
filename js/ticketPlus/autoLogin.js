/**
 * 因[登入資訊]可能會掉，所以加上：
 * 
 * IF [備份登入資訊，並還原]關閉 || now>=expiredTime
 *   清空 document_cookie，並 return
 * ENDIF
 * 
 * IF [備份登入資訊，並還原]開啟
 *   1.將 cookie[user、expiredTime] 存入 chrome.storage
 *   2.cookie[user] 為空值，且 chrome.storage[document_cookie] 有值時，
 *     將 chrome.storage[document_cookie] 還原至 cookie[user]
 * ENDIF
 */
chrome.storage.sync.get([
  "backup_login_info",
  "document_cookie",
], function (result) {
  const storage_backup_login_info = result.backup_login_info || false;
  const storage_document_cookie   = result.document_cookie || {};
  const cookie_user               = getCookie("user");
  const cookie_expiredTime        = storage_document_cookie.expiredTime;
  const expiredTime               = Number(cookie_expiredTime);
  const now                       = Date.now();

  // 檢查是否過期
  if (!storage_backup_login_info || !cookie_expiredTime || now>=expiredTime) {
    // 清除過期資料
    chrome.storage.sync.remove("document_cookie");
    return;
  }

  if (!cookie_user && storage_document_cookie) {
    restoreCookies(storage_document_cookie);
  }

  // 重新確認 user Cookie
  if (getCookie("user")) {
    saveCookies({
      user: getCookie("user"),
      expiredTime: getCookie("expiredTime"),
    });
  }
});