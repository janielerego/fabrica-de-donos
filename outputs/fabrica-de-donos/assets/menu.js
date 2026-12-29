(function () {
  "use strict";
  var menu = document.querySelector(".menu-servicos");
  if (!menu) return;
  var abrir = menu.querySelector(".menu-abrir");
  var temMouse = window.matchMedia("(min-width: 861px) and (hover: hover)");
  var espera;
  abrir.setAttribute("role", "button");
  abrir.setAttribute("aria-controls", "submenuServicos");

  function mudar(aberto) {
    clearTimeout(espera);
    menu.classList.toggle("aberto", aberto);
    abrir.setAttribute("aria-expanded", String(aberto));
  }
  mudar(false);

  /* No celular, tocar em um item fecha também o menu do topo */
  function fecharCelular(e) {
    var botao = document.getElementById("menuButton");
    if (e.target.closest("a") && botao && botao.getAttribute("aria-expanded") === "true") botao.click();
  }

  /* Se o filtro dos serviços escondeu o card procurado, volta para "Todos" */
  function mostrarDestino(e) {
    var link = e.target.closest("a");
    var card = link && link.hash && document.getElementById(link.hash.slice(1));
    var todos = document.querySelector(".tabs button");
    if (card && card.hidden && card.classList.contains("service-card") && todos) todos.click();
  }

  menu.addEventListener("click", function (e) {
    if (!e.target.closest(".menu-abrir")) { mudar(false); fecharCelular(e); mostrarDestino(e); return; }
    e.preventDefault();
    e.stopPropagation();
    var cliqueDoMouse = temMouse.matches && e.detail > 0;
    mudar(cliqueDoMouse || !menu.classList.contains("aberto"));
  }, true);
  abrir.addEventListener("keydown", function (e) {
    if (e.key === " ") { e.preventDefault(); abrir.click(); }
  });
  menu.addEventListener("pointerenter", function (e) {
    if (e.pointerType === "mouse" && temMouse.matches) mudar(true);
  });
  menu.addEventListener("pointerleave", function (e) {
    if (e.pointerType === "mouse" && temMouse.matches) espera = setTimeout(function () { mudar(false); }, 180);
  });
  menu.addEventListener("focusout", function (e) {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) mudar(false);
  });
  document.addEventListener("click", function (e) {
    if (!menu.contains(e.target)) mudar(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("aberto")) { mudar(false); abrir.focus(); }
  });
})();
