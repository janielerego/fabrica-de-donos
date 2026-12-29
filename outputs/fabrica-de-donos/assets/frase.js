(function () {
  "use strict";
  var titulo = document.querySelector(".frase-titulo");
  if (!titulo || titulo.querySelector(".palavra")) return;

  /* Ajustes: em que altura da tela começa e quanto de rolagem leva (0 a 1) */
  var INICIO = .88;
  var PERCURSO = .5;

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
    var avanco = entre((tela * INICIO - titulo.getBoundingClientRect().top) / (tela * PERCURSO));
    palavras.forEach(function (palavra, i) {
      palavra.style.setProperty("--luz", entre(avanco * (palavras.length + 1) - i).toFixed(3));
    });
    if (destaque) destaque.style.setProperty("--traco", entre((avanco - .55) / .45).toFixed(3));
  }
  function pedir() {
    if (!pedido) { pedido = true; requestAnimationFrame(pintar); }
  }
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  pintar();
})();
