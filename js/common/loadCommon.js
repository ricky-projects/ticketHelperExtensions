let intervalTime = 100;
let areaListSelector = null;

//取得 Cookie
function getCookie(name) {
  const match = document.cookie.match(
    new RegExp("(?:^|; )" + name + "=([^;]*)"),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

// 設定 Cookie
function setCookie(name, value) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;
}

// 備份 Cookie
function saveCookies(cookies) {
  if (!cookies) return;
  chrome.storage.local.set({
    document_cookie: cookies,
  },
  function () {
    // console.log("Cookie 備份完成", cookies);
  });
}

// 還原 Cookie
function restoreCookies(cookies) {
  if (!cookies) return;
  for (const [key, value] of Object.entries(cookies)) {
    setCookie(key, value);
  }
  // console.log("Cookie 還原完成", cookies);
}

//等待元素建立
function waitForElement(selector, parent = document, condition = null, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const findElement = () => {
      const element = parent.querySelector(selector);

      if (element && (!condition || condition(element))) {
        return element;
      }

      return null;
    };

    const check = () => {
      const element = findElement();

      if (element) {
        observer.disconnect();
        clearTimeout(timer);
        resolve(element);
      }
    };

    const observer = new MutationObserver(check);

    observer.observe(parent, {
      childList: true,
      subtree: true,
      attributes: true
    });

    const timer = setTimeout(() => {
      observer.disconnect();
      reject(new Error(`等待元素逾時：${selector}`));
    }, timeout);

    check();
  });
}

//從元素中取的[數值]
function getNumber(number_text) {
  if (!number_text) return 0;
  const match = number_text.replace(/,/g, '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}

async function simulateEvent(element, eventName) {
  if (!element || !element[0] || !eventName){
    return;
  }
  if (element[0][eventName]){
    element[0][eventName]();
  }
  const event = new Event(eventName, {
    isTrusted: true,
    bubbles: true,
    cancelable: true,
  });
  element[0].dispatchEvent(event);
}

async function simulateMouseEvent(element, eventName) {
  if (!element || !element[0] || !eventName){
    return;
  }
  const event = new MouseEvent(eventName, {
    isTrusted: true,
    bubbles: true,
    cancelable: true,
    view: window,
  });
  element[0].dispatchEvent(event);
}

function includesText(fullText, findText) {
  // console.log(fullText, findText);
  if (!findText || !fullText){
    return true;
  }
  const fullTextReplace = fullText
    .replace(/\s+/g, " ")
    .replace(/,/g, "")
    .replace(/，/g, "")
    .toLowerCase(),
  findTextReplace = findText
    .replace(/\s+/g, " ")
    .replace(/,/g, "")
    .replace(/，/g, "")
    .toLowerCase();
  return fullTextReplace.includes(findTextReplace);
}

const second  = 1000,
      minute  = second * 60,
      hour    = minute * 60,
      day     = hour * 24;
let offsetTime = 0,
  now,
  countdown;
async function calculateServerTimeOffset() {
  try {
    const response = await fetch(window.location.href, { method: 'HEAD' });
    const responseDate = response.headers.get('Date');
    if (!responseDate) {
      console.error('Failed to get Date header from response.');
      return;
    }
    const serverTime = new Date(responseDate).getTime();
    const localTime = Date.now();
    offsetTime = serverTime - localTime;
    if (isNaN(offsetTime)) {
      console.error('Failed to calculate server time offset:', offsetTime);
    }else{
      console.log({
        '伺服器時間': serverTime,
        '本地時間': localTime,
        '時間差': `${offsetTime}毫秒`,
      });
    }
  } catch (error) {
    console.error('Failed to fetch server time:', error);
  }
}

function getCorrectedServerTime() {
  return new Date(Date.now() + offsetTime);
}
async function checkEventStart(eventTime) {
  if (!eventTime) {
    return false;
  }
  // await calculateServerTimeOffset();
  // setInterval(calculateServerTimeOffset, minute * 5);
  now = getCorrectedServerTime();
  const eventStartTime = new Date(eventTime);
  countdown = eventStartTime - now;
  return (countdown <= 0*second);
}

function countDownTime(eventsContainer, areaListSelector, eventTime, timesUpCallback) {
  const eventStartTime = new Date(eventTime);
  eventsContainer[0]?.scrollIntoView();
  async function updateCountdown() {
    const eventCountdownEl = eventsContainer.find('#eventCountdown').length
      ? eventsContainer.find('#eventCountdown')
      : $('<div id="eventCountdown" style="background-color: yellow; padding: 5px;"></div>').prependTo(eventsContainer);
    now = getCorrectedServerTime();
    countdown = eventStartTime - now;
    if (countdown > 0*second) {
      const days          = Math.floor(countdown / day);
      const hours         = Math.floor((countdown % day) / hour);
      const minutes       = Math.floor((countdown % hour) / minute);
      const seconds       = Math.floor((countdown % minute) / second);
      const milliseconds  = countdown % second;
      eventCountdownEl.text(`
        活動將開始於 ${eventTime}
        ，現在時間 ${now.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false })}
        ，倒數 ${days}天 ${('0' + hours).slice(-2)}:${('0' + minutes).slice(-2)}:${('0' + seconds).slice(-2)}.${('00' + milliseconds).slice(-3)}
      `);
      requestAnimationFrame(updateCountdown);
    } else if($(areaListSelector).length){
      eventCountdownEl.remove();
      if(timesUpCallback){
        timesUpCallback();
      }
    }else{
      location.reload();
    }
  }
  updateCountdown();
}

let lastUrl = location.href;
function watchUrlChange(onChangeCallback){
  setInterval(() => {
      const currentUrl = location.href;
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        if(onChangeCallback){
          onChangeCallback(lastUrl);
        }
      }
  }, 100);
}