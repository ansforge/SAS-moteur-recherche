export function dispatchCustomEvent(evtName, evtData) {
  const customEvt = new CustomEvent(evtName, { bubbles: true, detail: evtData });
  document.dispatchEvent(customEvt);
}
