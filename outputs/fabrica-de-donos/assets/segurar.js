/* Formulário de contratação: segurar o botão do resumo para confirmar o envio.
   Teclado e leitor de tela confirmam com um acionamento normal. */
(function () {
  "use strict";
  var form = document.querySelector("form");
  var button = document.getElementById("confirmarEnvio");
  if (!form || !button) return;
  function confirmar() { button.dispatchEvent(new CustomEvent("fd:confirmado")); }
  button.dataset.segurar = "1"; /* avisa a página que a confirmação é por aqui */
  var HOLD = 1100, timer = null;

  var css = document.createElement("style");
  css.textContent =
    ".segurar{position:relative;overflow:hidden;isolation:isolate;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}" +
    ".segurar::before{content:'';position:absolute;inset:0;z-index:-1;background:#ffe9a8;transform:scaleX(0);transform-origin:left;transition:transform .25s ease-out}" +
    ".segurar.segurando::before{transform:scaleX(1);transition:transform " + HOLD + "ms linear}" +
    ".segurar:focus-visible{outline:3px solid #0f172a;outline-offset:3px}" +
    "@media(prefers-reduced-motion:no-preference){.segurar{transition:scale .16s ease-out}.segurar.segurando{scale:.97}}";
  document.head.appendChild(css);

  function label(text) { button.textContent = text; }
  function idle() { label("Segure para confirmar e enviar"); }
  function stop() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    button.classList.remove("segurando");
    label("Continue segurando até completar");
  }
  idle();

  button.addEventListener("pointerdown", function (event) {
    if (event.button !== 0) return;
    button.classList.add("segurando");
    label("Segure…");
    timer = setTimeout(function () {
      timer = null;
      button.classList.remove("segurando");
      idle();
      confirmar();
    }, HOLD);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (name) { button.addEventListener(name, stop); });
  button.addEventListener("contextmenu", function (event) { event.preventDefault(); });
  // detail > 0 é clique de mouse ou toque; teclado e leitor de tela chegam com 0
  button.addEventListener("click", function (event) { if (event.detail === 0) confirmar(); });

  // Cláusula sem aceite: abre sozinha, para o navegador poder apontar o que falta
  form.addEventListener("invalid", function (event) {
    var clause = event.target.closest("details");
    if (clause) clause.open = true;
  }, true);
})();
