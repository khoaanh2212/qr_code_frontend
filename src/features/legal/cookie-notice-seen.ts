/** Where the browser remembers that the cookie notice was understood ("ok"). */
export const COOKIE_NOTICE_KEY = "proofqr:cookie-notice";

/**
 * Run first in <body> while the page is parsed: marks <html> for a visitor who already understood
 * the notice, so globals.css hides it before the first paint. The notice is in the server HTML
 * (it must not appear after load and push the page down), and the choice lives only in the
 * browser, so this is the one place that can decide in time. Plain module, not "use client":
 * server layouts read the string.
 */
export const COOKIE_NOTICE_SEEN_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(COOKIE_NOTICE_KEY)})==="ok")document.documentElement.dataset.cookieNoticeSeen=""}catch(e){}`;
