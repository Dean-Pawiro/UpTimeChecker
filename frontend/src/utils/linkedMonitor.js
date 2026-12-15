// Alert emails link to /?monitor=<id>. Changes that into the address of the
// monitor's page, before the app reads the address.
export function openLinkedMonitor() {
  const id = Number(new URLSearchParams(window.location.search).get('monitor'));
  if (Number.isInteger(id) && id > 0) {
    window.history.replaceState(null, '', `${window.location.pathname}#/monitors/${id}`);
  }
}
