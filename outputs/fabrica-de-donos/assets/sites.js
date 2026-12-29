/* Abas dos tipos de site. Sem este arquivo, os quatro painéis aparecem um abaixo do outro. */
(function () {
  "use strict";
  var grupo = document.querySelector(".tipos");
  if (!grupo) return;
  var paineis = Array.prototype.slice.call(grupo.querySelectorAll(".tipo-painel"));
  var lista = document.createElement("div");
  lista.className = "tipos-abas";
  lista.setAttribute("role", "tablist");
  lista.setAttribute("aria-label", "Tipos de site");

  var abas = paineis.map(function (painel, i) {
    var aba = document.createElement("button");
    aba.type = "button";
    aba.id = "aba-" + painel.id;
    aba.textContent = painel.dataset.aba;
    aba.setAttribute("role", "tab");
    aba.setAttribute("aria-controls", painel.id);
    painel.setAttribute("role", "tabpanel");
    painel.setAttribute("aria-labelledby", aba.id);
    aba.addEventListener("click", function () { abrir(i, true); });
    lista.appendChild(aba);
    return aba;
  });

  function abrir(n, animar) {
    paineis.forEach(function (painel, i) {
      painel.hidden = i !== n;
      painel.classList.toggle("trocou", animar && i === n);
      abas[i].setAttribute("aria-selected", String(i === n));
      abas[i].tabIndex = i === n ? 0 : -1;
    });
  }

  lista.addEventListener("keydown", function (e) {
    var atual = abas.indexOf(document.activeElement);
    var destino = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: abas.length - 1 }[e.key];
    if (destino === undefined || atual < 0) return;
    e.preventDefault();
    destino = (destino + abas.length) % abas.length;
    abrir(destino, true);
    abas[destino].focus();
  });

  grupo.insertBefore(lista, grupo.firstChild);
  abrir(0, false);

  /* Links do menu, como #tipo-sistema, abrem a aba certa */
  function abrirPeloLink() {
    var n = paineis.findIndex(function (p) { return "#" + p.id === window.location.hash; });
    if (n < 0) return;
    abrir(n, true);
    grupo.scrollIntoView();
  }
  window.addEventListener("hashchange", abrirPeloLink);
  abrirPeloLink();
})();

/* Movimento da página. Só roda para quem aceita animações. */
(function () {
  "use strict";
  var palco = document.querySelector(".sites-palco");
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!palco || calmo || !("IntersectionObserver" in window)) return;

  /* Pausa: pelo botão ou quando a capa sai da tela */
  var capa = document.querySelector(".sites-capa");
  var botao = palco.querySelector(".vitrine-pausa");
  var pausado = false;
  var visivel = true;
  function aplicar() { palco.classList.toggle("sites-parado", pausado || !visivel); }
  botao.addEventListener("click", function () {
    pausado = !pausado;
    botao.setAttribute("aria-pressed", String(pausado));
    aplicar();
  });
  new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; aplicar(); }).observe(palco);

  /* Profundidade: as janelas sobem em velocidades diferentes */
  var camadas = [[".janela-grande", -.05], [".janela-pequena", -.14], [".vitrine-selo", -.2]].map(function (c) {
    return [palco.querySelector(c[0]), c[1]];
  });
  var pedido = false;
  function mover() {
    pedido = false;
    if (pausado || !visivel) return;
    var y = Math.min(window.scrollY, capa.offsetHeight);
    camadas.forEach(function (c) { c[0].style.setProperty("--sobe", (y * c[1]).toFixed(1) + "px"); });
  }
  window.addEventListener("scroll", function () {
    if (!pedido) { pedido = true; requestAnimationFrame(mover); }
  }, { passive: true });

  /* Frase grande: uma palavra de cada vez */
  document.querySelectorAll(".frase-titulo").forEach(function (titulo) {
    var n = 0;
    (function dividir(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
        if (filho.nodeType === 1) { dividir(filho); return; }
        if (filho.nodeType !== 3) return;
        var partes = document.createDocumentFragment();
        filho.textContent.split(/(\s+)/).forEach(function (parte) {
          if (!parte.trim()) { partes.appendChild(document.createTextNode(parte)); return; }
          var palavra = document.createElement("span");
          palavra.className = "palavra";
          palavra.style.setProperty("--p", n++);
          palavra.textContent = parte;
          partes.appendChild(palavra);
        });
        no.replaceChild(partes, filho);
      });
    })(titulo);
  });

  /* Blocos que entram ao rolar. Ignora o que o movimento.js já controla. */
  var olho = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      olho.unobserve(e.target);
      e.target.classList.replace("sites-espera", "sites-entra");
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".frase-titulo, .frase-texto, .frase-lista > div, .valor").forEach(function (el) {
    if (el.classList.contains("rv") || el.getBoundingClientRect().top < window.innerHeight) return;
    var i = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty("--atraso", (i % 4) * 70 + "ms");
    el.classList.add("sites-espera");
    olho.observe(el);
  });

  /* Fim da entrada: devolve o card ao normal para o efeito do mouse */
  document.addEventListener("animationend", function (e) {
    if (e.target.classList.contains("sites-entra")) e.target.classList.remove("sites-entra");
  });

  /* O desenho da primeira aba anima quando aparece */
  var tipos = document.querySelector(".tipos");
  var primeira = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    primeira.disconnect();
    var painel = tipos.querySelector(".tipo-painel:not([hidden])");
    if (painel) painel.classList.add("trocou");
  }, { threshold: .25 });
  if (tipos) primeira.observe(tipos);
})();
