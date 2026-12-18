function pageLoad(){
  autoLogin();
  areaListSelector = '';
  if (location.pathname === '/block.html') {
    initBlockPage();
  } else if (location.pathname==='' || location.pathname==='/') {
    initIndexPage();
  } else if (location.pathname.startsWith('/activity/')) {
    areaListSelector  = '.sesstion-item>div';
    initActivityPage();
  } else if (location.pathname.startsWith('/order/')) {
    areaListSelector = '.price-group .seats-area>.v-expansion-panel';
    initOrderPage();
  }
}

/**
 * 因[登入資訊]可能會掉，所以加上：
 * 
 * IF [備份登入資訊，並還原]關閉 || now>=expiredTime
 *   清空 document_cookie，並 return
 * ENDIF
 * 
 * IF [備份登入資訊，並還原]開啟
 *   1.將 cookie[user、expiredTime] 存入 chrome.storage.local
 *   2.cookie[user] 為空值，且 chrome.storage.local[document_cookie] 有值時，
 *     將 chrome.storage.local[document_cookie] 還原至 cookie[user]
 * ENDIF
 */
async function autoLogin() {
  // 取得使用者設定
  const { backup_login_info = false } =
    await chrome.storage.sync.get("backup_login_info");

  // 取得本機 Cookie 備份
  const { document_cookie = {} } =
    await chrome.storage.local.get("document_cookie");

  const cookie_user        = getCookie("user");
  const cookie_expiredTime = document_cookie.expiredTime;
  const expiredTime        = Number(cookie_expiredTime);
  const now                = Date.now();

  // 檢查是否過期
  if (!backup_login_info || !cookie_expiredTime || now>=expiredTime) {
    await chrome.storage.local.remove("document_cookie");
  } else if (!cookie_user && document_cookie) {
    restoreCookies(document_cookie);
  }

  // 重新確認 user Cookie
  if (getCookie("user")) {
    saveCookies({
      user: getCookie("user"),
      expiredTime: getCookie("expiredTime"),
    });
  }
}

pageLoad();
watchUrlChange(pageLoad);