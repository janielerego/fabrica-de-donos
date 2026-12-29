/* Vitrine de serviços da capa. Sem este arquivo, os serviços continuam visíveis rolando para o lado. */
(function () {
  "use strict";
  var vitrine = document.querySelector(".vitrine");
  if (!vitrine) return;
  var trilho = vitrine.querySelector(".vt-trilho");
  var itens = trilho.children;
  var conta = vitrine.querySelector(".vt-conta");
  var pausa = vitrine.querySelector(".vt-pausa");
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var parada = calmo, visivel = true, ocupada = false, relogio = 0;

  function passo() { return itens[1].offsetLeft - itens[0].offsetLeft; }
  function atual() { return Math.round(trilho.scrollLeft / passo()); }
  function ir(n) { trilho.scrollTo({ left: (n + itens.length) % itens.length * passo() }); }
  function ajustar() {
    window.clearInterval(relogio);
    vitrine.classList.toggle("vt-parada", parada || !visivel);
    if (!parada && visivel && !ocupada) relogio = window.setInterval(function () { if (!document.hidden) ir(atual() + 1); }, 4500);
  }
  function parar(valor) {
    parada = valor;
    pausa.textContent = parada ? "Continuar" : "Pausar";
    ajustar();
  }

  vitrine.querySelector(".vt-controles").hidden = false;
  if (calmo) pausa.hidden = true;
  vitrine.querySelector(".vt-antes").addEventListener("click", function () { parar(true); ir(atual() - 1); });
  vitrine.querySelector(".vt-depois").addEventListener("click", function () { parar(true); ir(atual() + 1); });
  pausa.addEventListener("click", function () { parar(!parada); });
  trilho.addEventListener("scroll", function () {
    var texto = atual() + 1 + " de " + itens.length;
    if (conta.textContent !== texto) conta.textContent = texto;
  }, { passive: true });

  /* Espera enquanto a pessoa lê, toca ou navega pelo teclado */
  function ocupar(valor) { return function () { ocupada = valor; ajustar(); }; }
  vitrine.addEventListener("mouseenter", ocupar(true));
  vitrine.addEventListener("mouseleave", ocupar(false));
  vitrine.addEventListener("focusin", ocupar(true));
  vitrine.addEventListener("focusout", ocupar(false));
  trilho.addEventListener("touchstart", function () { parar(true); }, { passive: true });

  /* Link direto para um serviço, como #manutencao */
  function destino() {
    var alvo = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!alvo || alvo.parentNode !== trilho) return;
    parar(true);
    ir(Array.prototype.indexOf.call(itens, alvo));
  }
  window.addEventListener("hashchange", destino);
  window.addEventListener("resize", function () { if (parada) ir(atual()); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ajustar(); }).observe(vitrine);
  }
  ajustar();
  destino();
})();
