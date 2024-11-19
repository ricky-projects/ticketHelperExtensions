//[取票人資訊]
const idInputRadio              = $("#idInputRadio");//識別碼類型(取票人) [身分證字號、護照/居留證/入出境許可證號碼]
const idNumber                  = $("#idNumber");//取票識別碼(取票人)
const mobilePhone               = $("#mobilePhone");//手機號碼(取票人)
const email                     = $("#email");//電子郵件(取票人)
//[乘客資訊]
const passengerDataIdNumberType = $(".id-select:not(#idInputRadio)");//證件類型(乘客) [身分證字號、護照/居留證/入出境許可證號碼]
const passengerDataIdNumber     = $(".passengerDataIdNumber");//證件號碼(乘客)
//[高鐵會員資訊]
const notMember                 = $("#memberSystemRadio3");//非高鐵會員 TGo／企業會員
const isMember                  = $("#memberSystemRadio1");//高鐵會員 TGo 帳號
const memberAccount             = $("#msNumber");//身分證字號/會員卡號/手機號碼(已認證)
const memberSameAsIdNumber      = $("#memberShipCheckBox");//同取票人身分證字號
const isCompanyMember           = $("#memberSystemRadio2");//企業會員統編
const companyNumber             = $("#guNumber");//企業統一編號
//[同意條款、確認訂票]
const agree                     = $("[name='agree']");//同意條款
const submitButton              = $('#isSubmit');//確認訂票
const step3ConfirmModal         = $('#step3ConfirmModal');//確認訂票視窗
const divErrMSG                 = $('#divErrMSG');//錯誤訊息

export function ticketInfo() {
  chrome.storage.sync.get(['preFilledData'], function (result) {
    const preFilledData = result.preFilledData || {};
    if(preFilledData.idInputRadio){
      idInputRadio.val(preFilledData.idInputRadio);
    }
    if(preFilledData.idNumber){
      idNumber.val(preFilledData.idNumber);
    }
    if(preFilledData.mobilePhone){
      mobilePhone.val(preFilledData.mobilePhone);
    }
    if(preFilledData.email){
      email.val(preFilledData.email);
    }
    if(preFilledData['passengerDataIdNumberType[]']){
      for (let i = 0; i < preFilledData['passengerDataIdNumberType[]'].length; i++) {
        passengerDataIdNumberType.eq(i).val(preFilledData['passengerDataIdNumberType[]'][i]);
      }
    }
    if(preFilledData['passengerDataIdNumber[]']){
      for (let i = 0; i < preFilledData['passengerDataIdNumber[]'].length; i++) {
        passengerDataIdNumber.eq(i).val(preFilledData['passengerDataIdNumber[]'][i]);
      }
    }
    if(preFilledData.memberSystemRadio){
      if(preFilledData.memberSystemRadio === 'memberSystemRadio3'){
        notMember.prop('checked', true);
      }else if(preFilledData.memberSystemRadio === 'memberSystemRadio1'){
        isMember.prop('checked', true);
      }else if(preFilledData.memberSystemRadio === 'memberSystemRadio2'){
        isCompanyMember.prop('checked', true);
      }
    }
    if(preFilledData.memberAccount){
      memberAccount.val(preFilledData.memberAccount);
    }
    if(preFilledData.memberSameAsIdNumber){
      memberSameAsIdNumber.prop('checked', true);
    }
    if(preFilledData.companyNumber){
      companyNumber.val(preFilledData.companyNumber);
    }
    agree.prop('checked', true);
    //有確認訂票視窗時不自動送出
    if(step3ConfirmModal.css('display') === 'block'){
      return;
    }
    //有錯誤訊息時不自動送出
    if(divErrMSG.css('display') === 'block'){
      return;
    }
    submitButton.click();
  });
}