/* Formulário de contratação: segurar o botão para confirmar o envio.
   Teclado e leitor de tela enviam com um acionamento normal. */
(function () {
  "use strict";
  var form = document.querySelector("form");
  var button = form && form.querySelector("button[type='submit']");
  if (!button || !form.requestSubmit || !window.PointerEvent) return;
  var HOLD = 1100, timer = null, sending = false;

  var css = document.createElement("style");
  css.textContent =
    "button[type=submit]{position:relative;overflow:hidden;isolation:isolate;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}" +
    "button[type=submit]::before{content:'';position:absolute;inset:0;z-index:-1;background:#ffe9a8;transform:scaleX(0);transform-origin:left;transition:transform .25s ease-out}" +
    "button[type=submit].segurando::before{transform:scaleX(1);transition:transform " + HOLD + "ms linear}" +
    "button[type=submit]:focus-visible{outline:3px solid #fff;outline-offset:3px}" +
    "@media(prefers-reduced-motion:no-preference){button[type=submit]{transition:scale .5s cubic-bezier(.34,1.8,.5,1)}button[type=submit].segurando{scale:.975}}";
  document.head.appendChild(css);

  function label(text) { button.textContent = text; }
  function idle() { sending = false; label("Segure para confirmar e enviar"); }
  function stop() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    button.classList.remove("segurando");
    label("Continue segurando até completar");
  }
  idle();

  button.addEventListener("pointerdown", function (event) {
    if (event.button !== 0 || sending) return;
    button.classList.add("segurando");
    label("Segure…");
    timer = setTimeout(function () {
      timer = null;
      button.classList.remove("segurando");
      idle();
      form.requestSubmit(button);
    }, HOLD);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (name) { button.addEventListener(name, stop); });
  button.addEventListener("contextmenu", function (event) { event.preventDefault(); });
  // detail > 0 é clique de mouse ou toque; teclado e leitor de tela chegam com 0
  button.addEventListener("click", function (event) { if (event.detail > 0 || sending) event.preventDefault(); });

  // Cláusula sem aceite: abre sozinha, para o navegador poder apontar o que falta
  form.addEventListener("invalid", function (event) {
    var clause = event.target.closest("details");
    if (clause) clause.open = true;
  }, true);
  form.addEventListener("submit", function (event) {
    if (sending) { event.preventDefault(); return; }
    sending = true;
    label("Enviando…");
  });
  window.addEventListener("pageshow", idle);
})();
