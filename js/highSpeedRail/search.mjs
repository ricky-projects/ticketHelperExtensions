const intervalTime = 100;
const monthList = ['', '一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const selectStartStation = $('[name="selectStartStation"]'); // 出發站
const selectDestinationStation = $('[name="selectDestinationStation"]'); // 抵達站
const toTimeInputField = $('#toTimeInputField'); // 出發日期
const toTimeTable = $('[name="toTimeTable"]'); // 出發時間
const ticketAmount = $('[name="ticketPanel:rows:0:ticketAmount"]'); // (全票)張數
const typesOfTrain = $('[name="trainTypeContainer:typesoftrain"]'); // 車次需求
const securityCodeImg = $('#BookingS1Form_homeCaptcha_passCode'); // 驗證碼圖片
const securityCode = $('[name="homeCaptcha:securityCode"]'); // 驗證碼輸入框
const submitButton = $('[name="SubmitButton"]');
const areaListSelector = '#BookingS1Form';
const eventsContainer = $(areaListSelector);
let startDate = '';
let snapUpDate = '';

function search() {
  const waitTicketListOpen = setInterval(() => {
    if ($('.flatpickr-day').length === 0) {
      return;
    }
    clearInterval(waitTicketListOpen);

    chrome.storage.sync.get([
      "autoChooseSession",
      "startStation",
      "destinationStation",
      "snapUpDate",
      "startDate",
      "startTime",
      "numberOfAdultTickets"
    ], async function (result) {
      const autoChooseSession = result.autoChooseSession || false;
      const startStation = result.startStation || '';
      const destinationStation = result.destinationStation || '';
      const startTime = result.startTime || '';
      const numberOfAdultTickets = result.numberOfAdultTickets || 2;
      startDate = result.startDate || '';
      snapUpDate = result.snapUpDate || '';

      if(!autoChooseSession){
        return;
      }

      if(startStation){
        const startStationVal = selectStartStation.find(`option:contains("${startStation}")`).val() || '';
        selectStartStation
          .val(startStationVal)
          .change();
      }

      if(destinationStation){
        const destinationStationVal = selectDestinationStation.find(`option:contains("${destinationStation}")`).val() || '';
        selectDestinationStation
          .val(destinationStationVal)
          .change();
      }

      if(startDate){
        const now = new Date();
        const snapUpDateObj = new Date(snapUpDate);
        if(snapUpDateObj < now){
          loadSessionList();
        }else{
          countDownTime(eventsContainer, areaListSelector, snapUpDate+' 00:00:00', loadSessionList);
        }
      }

      if(startTime){
        const startTimeVal = toTimeTable.find(`option:contains("${startTime}")`).val() || '';
        toTimeTable
          .val(startTimeVal)
          .change();
      }

      if(numberOfAdultTickets){
        ticketAmount
          .val(`${numberOfAdultTickets}F`)
          .change();
      }

      // 限定早鳥優惠車次
      typesOfTrain
        .val(1)
        .change();

      const originWidth = securityCodeImg.width() || 141,
            originHeight = securityCodeImg.height() || 48,
            changeScale = 1.5;
      securityCodeImg
        .width(originWidth * changeScale)
        .height(originHeight * changeScale);

      securityCode
        .focus()
        .select();
    });
  }, intervalTime);
}

async function loadSessionList() {
  const [year, month, day] = startDate.split('-');
  toTimeInputField
    .attr('limit', `${year}/${month}/${day}`)
    .attr('slimit', `${year}/${month}/${day}`);
  $(`.flatpickr-day[aria-label="${monthList[month * 1]} ${day * 1}, ${year}"]`)
    .removeClass('flatpickr-disabled')
    .click();
  if(securityCode.val()){
    await simulateMouseEvent(submitButton, 'click');
  }
}

export { search };