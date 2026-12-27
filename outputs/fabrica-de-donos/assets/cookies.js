(function () {
  "use strict";

  var COOKIE_NAME = "fd_cookie_consent";
  var MAX_AGE = 60 * 60 * 24 * 180; // 180 dias

  function readCookie(name) {
    var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var match = document.cookie.match(new RegExp("(?:^|; )" + escaped + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : null;
  }

  function writeCookie(name, value) {
    var parts = [
      name + "=" + encodeURIComponent(value),
      "Max-Age=" + MAX_AGE,
      "Path=/",
      "SameSite=Lax"
    ];
    if (window.location.protocol === "https:") parts.push("Secure");
    document.cookie = parts.join("; ");
  }

  function getConsent() {
    var val = readCookie(COOKIE_NAME);
    if (val === "all" || val === "essential") return val;
    try {
      var stored = window.localStorage.getItem(COOKIE_NAME);
      if (stored === "all" || stored === "essential") return stored;
    } catch (e) {}
    return null;
  }

  function saveConsent(choice) {
    writeCookie(COOKIE_NAME, choice);
    try {
      window.localStorage.setItem(COOKIE_NAME, choice);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent("fd:cookie-consent", { detail: { choice: choice } }));
  }

  function injectStyles() {
    if (document.getElementById("fdCookieStyles")) return;
    var style = document.createElement("style");
    style.id = "fdCookieStyles";
    style.textContent = [
      ".fd-cookie-banner{position:fixed;z-index:90;left:16px;right:16px;bottom:16px;max-width:780px;margin:0 auto;padding:20px 22px;border:1px solid rgba(228,197,120,.45);border-radius:16px;background:#101923;color:#fff;box-shadow:0 18px 40px rgba(0,0,0,.35);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 22px;font-family:Arial,Helvetica,sans-serif;line-height:1.5;}",
      ".fd-cookie-banner[hidden]{display:none;}",
      ".fd-cookie-copy{flex:1 1 320px;font-size:.92rem;color:rgba(255,255,255,.88);}",
      ".fd-cookie-copy strong{display:block;margin-bottom:4px;color:#e4c578;font-size:.98rem;}",
      ".fd-cookie-copy a{color:#e4c578;font-weight:700;text-decoration:underline;text-underline-offset:3px;}",
      ".fd-cookie-copy a:hover{color:#fff;}",
      ".fd-cookie-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;}",
      ".fd-cookie-btn{min-height:44px;padding:10px 18px;border-radius:999px;font:inherit;font-size:.9rem;font-weight:700;cursor:pointer;border:1.5px solid rgba(255,255,255,.55);background:transparent;color:#fff;transition:background .2s ease,color .2s ease,border-color .2s ease,transform .2s ease;}",
      ".fd-cookie-btn:hover{transform:translateY(-2px);border-color:#fff;}",
      ".fd-cookie-btn:focus-visible{outline:3px solid #b88932;outline-offset:3px;}",
      ".fd-cookie-btn.is-primary{border-color:#e4c578;background:#e4c578;color:#101923;}",
      ".fd-cookie-btn.is-primary:hover{background:#f0d78f;border-color:#f0d78f;color:#101923;}",
      "body.cookie-banner-open .whatsapp-float{opacity:0!important;visibility:hidden!important;pointer-events:none!important;}",
      ".cookie-prefs-link{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer;text-decoration:none;transition:color .2s ease;}",
      ".cookie-prefs-link:hover{color:#e4c578;}",
      "@media(max-width:600px){.fd-cookie-banner{left:12px;right:12px;bottom:12px;padding:18px;}.fd-cookie-actions{width:100%;}.fd-cookie-btn{flex:1 1 auto;text-align:center;}}",
      "@media(prefers-reduced-motion:reduce){.fd-cookie-btn{transition:none;}}"
    ].join("");
    document.head.appendChild(style);
  }

  function getPolicyHref() {
    var path = window.location.pathname || "";
    var isHome = path === "/" || /\/index\.html$/i.test(path);
    if (document.getElementById("politica")) return "#politica";
    if (document.querySelector('a[href="/#politica"]')) return "/#politica";
    return isHome ? "#politica" : "index.html#politica";
  }

  function buildBanner() {
    var existing = document.getElementById("fdCookieBanner");
    if (existing) return existing;

    var banner = document.createElement("aside");
    banner.id = "fdCookieBanner";
    banner.className = "fd-cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Preferências de cookies");
    banner.hidden = true;

    banner.innerHTML =
      '<div class="fd-cookie-copy">' +
        '<strong>Sua privacidade e cookies</strong>' +
        'Usamos cookies essenciais para lembrar suas preferências e garantir o bom funcionamento do site. Cookies opcionais só ficam ativos se você aceitar. Saiba mais em nossa ' +
        '<a href="' + getPolicyHref() + '">Política de Privacidade</a>.' +
      '</div>' +
      '<div class="fd-cookie-actions">' +
        '<button type="button" class="fd-cookie-btn" data-cookie-choice="essential">Apenas essenciais</button>' +
        '<button type="button" class="fd-cookie-btn is-primary" data-cookie-choice="all">Aceitar todos</button>' +
      '</div>';

    banner.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-cookie-choice]");
      if (!btn) return;
      var choice = btn.getAttribute("data-cookie-choice");
      saveConsent(choice);
      closeBanner();
    });

    document.body.appendChild(banner);
    return banner;
  }

  function openBanner() {
    injectStyles();
    var banner = buildBanner();
    banner.hidden = false;
    document.body.classList.add("cookie-banner-open");
  }

  function closeBanner() {
    var banner = document.getElementById("fdCookieBanner");
    if (banner) banner.hidden = true;
    document.body.classList.remove("cookie-banner-open");
  }

  function init() {
    injectStyles();
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-cookie-settings]");
      if (!trigger) return;
      event.preventDefault();
      openBanner();
    });

    if (!getConsent()) openBanner();
  }

  window.FDCookies = {
    getConsent: getConsent,
    hasAnalytics: function () { return getConsent() === "all"; },
    openBanner: openBanner,
    closeBanner: closeBanner
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
