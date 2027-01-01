// The seasonal design is active Jan 1–7, 2027, inclusive, in Japan.
// The date check also removes the decoration from a page left open at midnight.
(function () {
  "use strict";
  var start = Date.UTC(2026, 11, 31, 15);
  var end = Date.UTC(2027, 0, 7, 15);
  var root = document.documentElement;
  var className = "newyear-2027";
  var styleId = "newyear-2027-style";
  var greetingId = "newyear-2027-greeting";
  var timer;
  function sync() {
    var now = Date.now();
    var active = now >= start && now < end;
    root.classList.toggle(className, active);
    var sheet = document.getElementById(styleId);
    var greeting = document.getElementById(greetingId);
    if (active) {
      if (!sheet) {
        sheet = document.createElement("link");
        sheet.id = styleId;
        sheet.rel = "stylesheet";
        sheet.href = "/css/new-year-2027.css?v=1";
        document.head.appendChild(sheet);
      }
      var nav = document.querySelector(".r-top-quicknav");
      if (nav && !greeting) {
        greeting = document.createElement("div");
        greeting.id = greetingId;
        greeting.className = "ny-greeting";
        greeting.innerHTML = '<div class="ny-greeting-inner"><span class="ny-year">2027</span><div class="ny-greeting-copy"><strong>謹賀新年</strong><p>今年もセリエワーをよろしくお願いします。</p></div></div>';
        nav.insertAdjacentElement("afterend", greeting);
      }
    } else {
      if (greeting) greeting.remove();
      if (sheet) sheet.remove();
    }
    window.clearTimeout(timer);
    if (now < start) timer = window.setTimeout(sync, Math.min(start - now + 25, 2147483647));
    else if (active) timer = window.setTimeout(sync, end - now + 25);
  }
  sync();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync, { once: true });
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") sync();
  });
})();
