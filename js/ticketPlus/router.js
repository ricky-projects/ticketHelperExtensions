function pageLoad(){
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
pageLoad();
watchUrlChange(pageLoad);