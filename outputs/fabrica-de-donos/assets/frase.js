/* Frase grande: as palavras acendem conforme a página rola e, no fim, o traço cresce.
   Sem este arquivo, ou com "reduzir movimento" ligado, a frase aparece pronta. */
(function () {
  "use strict";
  var titulo = document.querySelector(".frase-titulo");
  if (!titulo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* Separa o texto em palavras, sem mudar o que é lido */
  (function dividir(no) {
    Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
      if (filho.nodeType === 1) { dividir(filho); return; }
      if (filho.nodeType !== 3) return;
      var partes = document.createDocumentFragment();
      filho.textContent.split(/(\s+)/).forEach(function (parte) {
        if (!parte.trim()) { partes.appendChild(document.createTextNode(parte)); return; }
        var palavra = document.createElement("span");
        palavra.className = "palavra";
        palavra.textContent = parte;
        partes.appendChild(palavra);
      });
      no.replaceChild(partes, filho);
    });
  })(titulo);

  var palavras = Array.prototype.slice.call(titulo.querySelectorAll(".palavra"));
  var destaque = titulo.querySelector("span:not(.palavra)");
  var pedido = false;
  function entre(v) { return Math.max(0, Math.min(1, v)); }

  function pintar() {
    pedido = false;
    var tela = window.innerHeight;
    /* Começa quando a frase entra na tela e termina antes do meio */
    var caixa = titulo.getBoundingClientRect();
    var centro = caixa.top + caixa.height / 2;
    var inicio = tela + caixa.height / 2;
    var fim = tela * .56;
    var passo = entre((inicio - centro) / (inicio - fim)) * (palavras.length + 2);
    palavras.forEach(function (palavra, i) {
      palavra.style.setProperty("--luz", entre((passo - i) / 1.6).toFixed(3));
    });
    if (destaque) destaque.style.setProperty("--traco", entre(passo - palavras.length - .8).toFixed(3));
  }
  function pedir() {
    if (!pedido) { pedido = true; requestAnimationFrame(pintar); }
  }

  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  pintar();
})();
