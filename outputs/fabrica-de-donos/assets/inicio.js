(function () {
  "use strict";
  var alvo = document.querySelector(".hero .button-row");
  var botao = document.querySelector(".whatsapp-float");
  if (!alvo || !botao || !("IntersectionObserver" in window)) return;

  new IntersectionObserver(function (entradas) {
    botao.classList.toggle("hidden", entradas[0].isIntersecting);
  }).observe(alvo);
})();
