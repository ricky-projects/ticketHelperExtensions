const ticketItems = $('.result-listing>span>label');
const submitButton = $('[name="SubmitButton"]');

export function choose() {
  if(ticketItems.length){
    chrome.storage.sync.get([
      "autoChooseTicket",
      "ticketList"
    ], async function (result) {
      const autoChooseTicket  = result.autoChooseTicket || false;
      const ticketList        = result.ticketList || [];
      if (autoChooseTicket && ticketList.length) {
        for await (const prioritySession of ticketList) {
          for await (const area of ticketItems) {
            const includesDepartureTime = !prioritySession.departureTime || includesText($(area).find('#QueryDeparture').text(), prioritySession.departureTime);
            const includesArrivalTime   = !prioritySession.arrivalTime || includesText($(area).find('#QueryArrival').text(), prioritySession.arrivalTime);
            const includesTrainCode     = !prioritySession.trainCode || includesText($(area).find('#QueryCode').text(), prioritySession.trainCode);
            const includesAny = includesDepartureTime && includesArrivalTime && includesTrainCode;
            if(includesAny){
              await simulateMouseEvent($(area), 'click');
              await submitButton[0].scrollIntoView(
                { behavior: 'smooth', block: 'end' }
              );
              break;
            }
          }
        }
      }
    });
  }
}