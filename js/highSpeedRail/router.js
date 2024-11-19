(async () => {
  const main = $('main');
  let action = '';
  if(main.hasClass('step-1')){//查詢車次
    action = 'search';
  }else if(main.hasClass('step-2')){//選擇車次
    action = 'choose';
  }else if(main.hasClass('step-3')){//取票資訊
    action = 'ticketInfo';
  }else if(main.hasClass('step-4')){//完成訂位
    // action = 'complete';
  }
  if(!action){
    return;
  }
  const { [action]: actionFunction } = await import(chrome.runtime.getURL(`js/highSpeedRail/${action}.mjs`));
  actionFunction();
})();