$(document).ready(function () {
  reloadData();

  chrome.storage.sync.get([
    'prioritySessionList',
    'ticketList'
  ], function (result) {
    if(result){
      for (const key in result) {
        if(result[key]){
          result[key].forEach(function (data) {
            addData(key, data);
          });
        }
      }
    }
  });

  $(".field-item").change(function () {
    const key = $(this).attr("name");
    let value;
    switch($(this).attr('type')) {
      case 'radio':
        value = $(`input[name="${key}"]:checked`).val();
        if(key == 'platform'){
          platformChange(value);
        }
        break;  
      case 'checkbox':
        value = $(this).prop("checked");
        break
      default:
        value = $(this).val();
        if(value && key==='eventCode'){
          value = eventCodeParse(value);
          $(this).val(value);
        }else if(key==='startDate'){
          getSnapUpDate($(this).val());
        }else if(key==='snapUpDate'){
          updateSnapUpDateDetails();
        }
        break;
    }
    updateStorage(key, value);
  });

  $('#linkToPlatform').click(function () {
    const platform = $('[name="platform"]:checked').val();
    const linkList = {
      kkTix         : 'https://kktix.com/',
      tixCraft      : 'https://tixcraft.com/',
      highSpeedRail : 'https://irs.thsrc.com.tw/IMINT/',
      ticketPlus    : 'https://ticketplus.com.tw/',
    };
    if(linkList[platform]){
      window.open(linkList[platform], '_blank');
    }
  });

  $('.fake-time>.hour, .fake-time>.minute').change(function () {
    const fakeTimeObj = $(this).parents('.fake-time'),
      realTimeObj = fakeTimeObj.children('.real-time'),
      hourObj = fakeTimeObj.children('.hour'),
      minuteObj = fakeTimeObj.children('.minute'),
      hour = hourObj.val() || '09',
      minute = minuteObj.val() || '00';
    if(hour && minute){
      hourObj.val(hour);
      minuteObj.val(minute);
      realTimeObj
        .val(`${hour}:${minute}`)
        .change();
    }
  });

  $(".add-data").click(function () {
    const key = $(this).parents('.obj-key').attr('key-name');
    addData(key, {});
  });

  $(".data-list").on('change', '.data-item>.data', function () {
    let data = [];
    const dataObj = $(this);
    const dataList = dataObj.parents('.data-list');
    const key = dataObj.parents('.obj-key').attr('key-name');
    dataList.children('.data-item').each(function () {
      let anyData = false;
      let item = {};
      $(this).children('.data').each(function () {
        const eachDataObj = $(this);
        item[eachDataObj.attr('data-key')] = eachDataObj.val();
        if(eachDataObj.val()){
          anyData = true;
        }
      });
      if(anyData){
        data.push(item);
      }
    });
    updateStorage(key, data);
  });

  $(".addCalender").click(function () {
    const startStation = $('[name="startStation"]').val(),
      destinationStation = $('[name="destinationStation"]').val(),
      startDate = $('[name="startDate"]').val(),
      snapUpDate = $('[name="snapUpDate"]').val(),
      startTime = $('[name="startTime"]').val(),
      numberOfAdultTickets = $('[name="numberOfAdultTickets"]').val();
    if(!snapUpDate){
      openPopup({
        'title': '錯誤',
        'content': [
          { 'type': 'h3', 'label': '請設定搶票日期' },
        ],
        'showCancel': false,
      });
      return;
    }
    const popupStartDate = new Date(snapUpDate);
    popupStartDate.setHours(popupStartDate.getHours() - 1);
    const popupStart = popupStartDate.toISOString().split('.')[0];
    const popupEnd = snapUpDate + 'T00:00';
    const popupTitle = `搶票高鐵票提醒：[${startStation} → ${destinationStation}]`;
    const popupLocation = '台灣高鐵網站';
    const popupDescription = [
      `搶票時間：${snapUpDate} 00:00`,
      `出發日期：${startDate}`,
      `出發時間：${startTime}`,
      `全票張數：${numberOfAdultTickets}`,
    ].join('\n');
    openPopup({
      'title': '加入行事曆',
      'content': [
        { 'type': 'text', 'label': '提醒標題', 'name': 'title', 'placeholder': '輸入提醒標題', 'value': popupTitle },
        { 'type': 'datetime-local', 'label': '開始時間', 'name': 'start', 'placeholder': '輸入開始時間', 'value': popupStart },
        { 'type': 'datetime-local', 'label': '結束時間', 'name': 'end', 'placeholder': '輸入結束時間', 'value': popupEnd },
        { 'type': 'text', 'label': '地點', 'name': 'location', 'placeholder': '輸入地點', 'value': popupLocation },
        { 'type': 'textarea', 'label': '描述', 'name': 'description', 'placeholder': '輸入描述', 'value': popupDescription },
      ],
      'confirmAction': async function () {
        $('#popup').hide();
        const data = [],
          popupData = $('.popup-data');
        for (const item of popupData) {
          const name = $(item).attr('name').replace('popup-', '');
          data[name] = $(item).val();
        }
        const calenderUrl = getCalenderUrl(data);
        openPopup({
          'title': '行事曆連結',
          'content': [
            { 'type': 'img', 'label': '手機加入請掃描', 'name': 'qrcode', 'src': await getQRCodeUrl(calenderUrl) },
          ],
          'confirmText': '前往',
          'confirmAction': function () {
            $('#popup').hide();
            window.open(calenderUrl, '_blank');
          },
        });
      },
    });
  });

  $('#preFilledData').click(function () {
    const numberOfAdultTickets = $('[name="numberOfAdultTickets"]').val() || 2,
      idNumberTypeOptions = { '0': '身分證字號', '1': '護照/居留證/入出境許可證號碼' },
      memberSystemRadioOptions = { 'memberSystemRadio3': '非高鐵會員 TGo／企業會員', 'memberSystemRadio1': '高鐵會員 TGo 帳號', 'memberSystemRadio2': '企業會員統編' };
    let memberInfo = [];
    chrome.storage.sync.get(['preFilledData'], function (result) {
      const preFilledData = result.preFilledData || {};
      for (let i = 0; i < numberOfAdultTickets; i++) {
        const passengerDataIdNumberType = preFilledData['passengerDataIdNumberType[]'] || [],
          passengerDataIdNumber = preFilledData['passengerDataIdNumber[]'] || [];
        memberInfo.push(
          { 'type': 'h4', 'label': `乘客${i + 1}` },
          { 'type': 'select', 'label': `證件類型`, 'name': 'passengerDataIdNumberType[]', 'value': passengerDataIdNumberType[i] || '0', 'options': idNumberTypeOptions },
          { 'type': 'text', 'label': `證件號碼`, 'name': 'passengerDataIdNumber[]', 'value': passengerDataIdNumber[i] || '', 'placeholder': '輸入乘客證件號碼' }
        );
      }
      openPopup({
        'title': '預填資料',
        'content': [
          { 'type': 'h2', 'label': '取票人資訊' },
          { 'type': 'select', 'label': '識別碼類型', 'name': 'idInputRadio', 'value': preFilledData['idInputRadio'] || '0', 'options': idNumberTypeOptions },
          { 'type': 'text', 'label': '取票識別碼', 'name': 'idNumber', 'value': preFilledData['idNumber'] || '', 'placeholder': '輸入取票識別碼' },
          { 'type': 'text', 'label': '手機號碼', 'name': 'mobilePhone', 'value': preFilledData['mobilePhone'] || '', 'placeholder': '輸入手機號碼' },
          { 'type': 'email', 'label': '電子郵件', 'name': 'email', 'value': preFilledData['email'] || '', 'placeholder': '輸入電子郵件' },
          { 'type': 'h2', 'label': '乘客資訊' },
          ...memberInfo,
          { 'type': 'h2', 'label': '高鐵會員資訊' },
          { 'type': 'radio', 'label': '會員身分', 'name': 'memberSystemRadio', 'value': preFilledData['memberSystemRadio'] || 'memberSystemRadio3', 'options': memberSystemRadioOptions },
          { 'type': 'text', 'label': '身分證字號/會員卡號/手機號碼(已認證)', 'name': 'memberAccount', 'value': preFilledData['memberAccount'] || '', 'placeholder': '輸入身分證字號/會員卡號/手機號碼(已認證)' },
          { 'type': 'checkbox', 'label': '同取票人身分證字號', 'name': 'memberSameAsIdNumber', 'value': preFilledData['memberSameAsIdNumber'] || false },
          { 'type': 'text', 'label': '企業統一編號', 'name': 'companyNumber', 'value': preFilledData['companyNumber'] || '', 'placeholder': '輸入企業統一編號' },
        ],
        'confirmAction': function () {
          $('#popup').hide();
          const data = {},
            popupData = $('.popup-data');
          for (const item of popupData) {
            const name = $(item).attr('name').replace('popup-', '');
            if($(item).attr('type') == 'radio'){
              if($(item).prop('checked')){
                data[name] = $(item).val();
              }
            }else if(name.includes('[]')){
              if(!data[name]){
                data[name] = [];
              }
              if($(item).attr('type')=='checkbox'){
                if($(item).prop('checked')){
                  data[name].push($(item).val());
                }
              }else{
                data[name].push($(item).val());
              }
            }else{
              if($(item).attr('type') == 'checkbox'){
                data[name] = $(item).prop('checked');
              }else{
                data[name] = $(item).val();
              }
            }
          }
          updateStorage('preFilledData', data);
        },
      });
    });
  });


  $('#load-setting-btn').click(async function () {
    let clipboardText = '';
    try {
      const text = await navigator.clipboard.readText();
      const data = JSON.parse(text.trim());
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        clipboardText = text;
      }
    } catch (error) {
      console.warn('剪貼簿內容無效：', error);
    }
    openPopup({
      'title': '請於文字框內貼上設定內容',
      'content': [
        {
          'type': 'textarea',
          'label': clipboardText ? '已自動帶入[剪貼簿內容]' : '',
          'name': 'load-settings-text',
          'placeholder': '請貼上先前複製的設定內容...',
          'value': clipboardText,
        },
      ],
      'confirmText': '載入設定',
      'confirmAction': async function () {
        try {
          // 取得文字框內容
          const text = $('[name="popup-load-settings-text').val();
          if (!text) {
            alert('請先貼上設定內容！');
            return;
          }
          // 解析 JSON
          const data = JSON.parse(text.trim());
          // 確認資料格式
          if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error('設定格式不正確');
          }
          await chrome.storage.sync.clear();
          // 寫入 Chrome Storage
          await chrome.storage.sync.set(data);
          $('#popup').hide();
          reloadData();
        } catch (error) {
          console.error('載入設定失敗：', error);
          alert('設定格式錯誤或載入失敗，請確認內容是否正確！');
        }
      },
    });
  });

  $('#copy-setting-btn').click(async function () {
    try {
      // 取得所有設定
      const data = await chrome.storage.sync.get(null);
      // 複製到剪貼簿
      await navigator.clipboard.writeText(JSON.stringify(data));
      console.log(data);
      openPopup({
        'title': '已複製設定',
        'content': [
          {
            'type': 'h4',
            'label': '可將複製的設定內容分享給他人，對方只需透過「載入設定」即可匯入並套用。',
          },
        ],
        'showCancel': false,
      });
    } catch (error) {
      console.error('複製失敗：', error);
      openPopup({
        'title': '複製失敗',
        'content': ['無法複製設定，請稍後再試。'],
        'showCancel': false,
      });
    }
  });

  $('#clear-setting-btn').click(function () {
    openPopup({
      'title': '確定要清除設定嗎?',
      'content': [
        { 'type': 'h4', 'label': '清除後將無法還原' },
      ],
      'confirmText': '確定',
      'confirmAction': async function () {
        $('#popup').hide();
        await chrome.storage.sync.clear();
        reloadData();
      },
    });
  });
});

function filterPlatformObj(obj, platform){
  obj.hide();
  for (const item of obj) {
    if(
      !$(item).attr('data-platform')
        ||
      $(item).attr('data-platform').split(',').includes(platform)
    ){
      $(item).show();
    }
  }
}

function platformChange(platform) {
  filterPlatformObj($('.hint'), platform);
  filterPlatformObj($('.hint-content>.flex-content>.flex-item'), platform);
  filterPlatformObj($('.content-item'), platform);
  let orderList = {
    prioritySessionList: {
      kkTix: {
        name: 1,
        time: 2,
        place: 3
      },
      tixCraft: {
        time: 1,
        name: 2,
        place: 3
      },
      ticketPlus: {
        name: 1,
        time: 2,
        place: 3
      }
    },
  };
  for (const key in orderList) {
    if(orderList[key][platform]){
      for (const dataKey in orderList[key][platform]) {
        $(`.obj-key[key-name="${key}"]>.key-list>.flex-item[data-key="${dataKey}"]`)
          .css('order', orderList[key][platform][dataKey]);
        $(`.obj-key[key-name="${key}"]>.data-list>.data-item>.data[data-key="${dataKey}"]`)
          .css('order', orderList[key][platform][dataKey]);
      }
    }
  }
}

function updateStorage(key, value) {
  let data = {};
  data[key] = value;
  chrome.storage.sync.set(data, function () {
    console.log(`${key} -> ${value}`);
  });
}

function initializeField(selector, key) {
  chrome.storage.sync.get([key], function (result) {
    switch($(selector).attr('type')) {
      case 'radio':
        const value = result[key] || $(`input[name="${key}"]:checked`).val() || $(`input[name="${key}"]:first`).val();
        $(`input[name="${key}"][value="${value}"]`).prop("checked", true);
        if(key == 'platform'){
          platformChange(value);
        }
        break;
      case 'checkbox':
        $(selector).prop("checked", result[key] || false);
        break
      default:
        $(selector).val(result[key] || '');
        if(key=='startDate'){
          updateStartDateMin();
        }else if(key=='snapUpDate'){
          updateSnapUpDateDetails();
        }else if(key=='startTime' && $(selector).val()){
          const [hour, minute] = $(selector).val().split(':');
          const fakeTimeObj = $(`.fake-time:has(${selector})`),
            hourObj = fakeTimeObj.children('.hour'),
            minuteObj = fakeTimeObj.children('.minute');
          hourObj.val(hour);
          minuteObj.val(minute);
        }
        break;
    }
  });
}

function eventCodeParse(eventCode) {
  const platform = $('[name="platform"]:checked').val(),
  compareList = {
    //https://${project}.kktix.cc/${compare}/${eventCode}
    kkTix: [
      'events',
    ],
    //https://tixcraft.com/${compare}/${eventCode}/../..
    tixCraft: [
      'activity',
      'activity/detail',
      'activity/game',
      'ticket/verify',
      'ticket/area',
      'ticket/ticket'
    ],
    //https://ticketplus.com.tw/${compare}/${eventCode}
    ticketPlus: [
      'activity',
      'order'
    ],
  };
  if(!platform || !compareList[platform]){
    return eventCode;
  }
  compareList[platform].forEach(function (compare) {
    if(eventCode.indexOf(`/${compare}/`) !== -1){
      const [domain, eventSegment] = eventCode.split(`/${compare}/`);
      if(eventSegment){//${eventCode}/../..
        eventCode = eventSegment.split('/')[0];//${eventCode}
      }
      return false;
    }
  });
  return eventCode;
}
function addData(key, data){
  const dataItem = $(`<div class="inline-flex-item data-item"></div>`);
  $(`.obj-key[key-name="${key}"]>.key-list>div`).each(function () {
    const dataKey = $(this).attr('data-key');
    dataItem.append(
      `<input type="text" class="flex-item data" placeholder="輸入關鍵字" data-key="${dataKey}" value="${data[dataKey] || ''}">`
    );
  });
  $(`.obj-key[key-name="${key}"]>.data-list`).append(dataItem);
}

const weekdayList = ['日', '一', '二', '三', '四', '五', '六'];
function getSnapUpDate(date){
  const snapUpDateObj = $('[name="snapUpDate"]'),
    snapUpDateDetailsObj = $('#snapUpDateDetails');
  if(!date){
    snapUpDateObj.val('').change();
    snapUpDateDetailsObj.html('　');
    return false;
  }
  const snapUpDate = new Date(date);
  const weekday = snapUpDate.getDay();
  let snapUpDay = 28;//4週前(28天)
  if(weekday == 0){ //星期日，提前2天
    snapUpDay += 2;
  }else if(weekday == 6){ //星期六，提前1天
    snapUpDay += 1;
  }
  snapUpDate.setDate(snapUpDate.getDate() - snapUpDay);
  const snapUpDateStr = snapUpDate.toISOString().split('T')[0];
  snapUpDateObj.val(snapUpDateStr).change();
}
function updateSnapUpDateDetails(){
  const snapUpDateObj = $('[name="snapUpDate"]'),
    snapUpDateDetailsObj = $('#snapUpDateDetails');
  if(!snapUpDateObj.val()){
    snapUpDateDetailsObj.html('　');
    return false;
  }
  const snapUpDate = new Date(snapUpDateObj.val());
  const snapUpWeekday = weekdayList[snapUpDate.getDay()];
  snapUpDateDetailsObj.html(`(${snapUpWeekday}) 00:00:00`);
}
function updateStartDateMin(){
  const startDateObj = $('[name="startDate"]'),
    startDateVal = startDateObj.val(),
    now = new Date(),
    localTime = new Date(now.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }));
  let snapUpDay = 29;//4週前(28天)
  const weekday = localTime.getDay();
  if(weekday == 5){
    snapUpDay += 2;
  }else if(weekday == 6){
    snapUpDay += 1;
  }
  localTime.setDate(localTime.getDate() + snapUpDay);
  const startDateStr = localTime.toISOString().split('T')[0];
  startDateObj.attr('min', startDateStr);
  if(startDateVal < startDateStr){
    startDateObj.val('').change();
  }
}

async function getQRCodeUrl(url) {
  if (!url)
    return '';
  const qrCodeObj = $('<div></div>');
  new QRCode(qrCodeObj[0], {
    text: url,
    width: 200,
    height: 200
  });
  let qrDataUrl = '';
  await new Promise((resolve) => {
    qrCodeObj.find('img').on('load', function () {
      qrDataUrl = this.src;
      resolve();
    });
  });
  qrCodeObj.remove();
  return qrDataUrl;
}

function getCalenderUrl(data){
  const start = data.start.replace(/-/g, '').replace(/:/g, '')+'00',
    end = data.end.replace(/-/g, '').replace(/:/g, '')+'00';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + `&text=${encodeURIComponent(data.title)}`
    + `&dates=${start}/${end}`
    + `&location=${encodeURIComponent(data.location)}`
    + `&details=${encodeURIComponent(data.description)}`;
}

function openPopup(inputOptions) {
  const popup = $('#popup'),
    popupHeader = $('#popup>.popup-content>.popup-header'),
    popupContent = $('#popup>.popup-content>.popup-body'),
    confirmBtn = $('#popup>.popup-content>.popup-footer>.confirm-btn'),
    cancelBtn = $('#popup>.popup-content>.popup-footer>.cancel-btn');
  const defaultOptions = {
    'title': '彈跳視窗',
    'content': [],
    'showConfirm': true,
    'confirmText': '確認',
    'showCancel': true,
    'cancelText': '取消',
    'confirmAction': function () {
      popup.hide();
    },
    'cancelAction': function () {
      popup.hide();
      popupContent.html('');
    },
  }, 
  options = Object.assign(defaultOptions, inputOptions);
  popup
    .css('display', 'flex');
  popupHeader
    .html(options.title);
  confirmBtn
    .html(options.confirmText)
    .show();
  cancelBtn
    .html(options.cancelText)
    .show();
  if(!options.showConfirm){
    confirmBtn
      .hide();
  }
  if(!options.showCancel){
    cancelBtn
      .hide();
  }
  if(options.content.length){
    popupContent.html('');
    options.content.forEach(function (item) {
      let content = null;
      switch(item.type){
        case 'h2':
        case 'h3':
        case 'h4':
          popupContent.append(`<${item.type}>${item.label}</${item.type}>`);
          return;
        case 'text':
        case 'number':
        case 'datetime-local':
        case 'time':
        case 'date':
        case 'email':
        case 'tel':
        case 'url':
        case 'password':
        case 'search':
        case 'color':
        case 'range':
        case 'hidden':
          content = $(`<input type="${item.type}" name="popup-${item.name}" class="popup-data" value="${item.value}" placeholder="${item.placeholder}">`);
          break;
        case 'textarea':
          content = $(`<textarea name="popup-${item.name}" class="popup-data" placeholder="${item.placeholder}">${item.value}</textarea>`);
          break;
        case 'select':
          content = $(`<select name="popup-${item.name}" class="popup-data"></select>`);
          for (const optionKey in item.options) {
            content.append(`<option value="${optionKey}" ${item.value == optionKey ? 'selected' : ''}>
              ${item.options[optionKey]}
            </option>`);
          }
          break;
        case 'radio':
          content = $(`<div class="switch-radio"></div>`);
          for (const optionKey in item.options) {
            content.append(`
            <label class="radio-item">
              <input type="radio" name="popup-${item.name}" class="popup-data" value="${optionKey}" ${item.value == optionKey ? 'checked' : ''}>
              ${item.options[optionKey]}
            </label>
            `);
          }
          break;
        case 'checkbox':
          content = $(`<label class="switch">
            <input type="checkbox" name="popup-${item.name}" class="popup-data" ${item.value ? 'checked' : ''}>
            <span class="slider"></span>
          </label>`);
          break;
        case 'img':
          content = $(`<img name="popup-${item.name}" class="popup-data" src="${item.src}">`);
          break;
      }
      if(!content){
        return;
      }
      popupContent.append(`
      <div class="content-item">
        <div class="title">
          ${item.label}
        </div>
        <div class="content">
          ${content.prop('outerHTML')}
        </div>
      </div>
      `);
    });
  }
  confirmBtn.off('click');
  cancelBtn.off('click');
  confirmBtn.click(options.confirmAction);
  cancelBtn.click(options.cancelAction);
}

function reloadData(){
  $(".field-item").each(function () {
    const key = $(this).attr("name");
    initializeField(`[name="${key}"]`, key);
  });
}