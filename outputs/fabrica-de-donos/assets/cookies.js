/* Cookies e preferências de privacidade.

   MODO A (lista vazia, situação atual): o site não mostra aviso e não grava escolha.
   MODO B (lista com itens): o aviso aparece e nada opcional carrega antes do aceite.

   Google Analytics e Pixel já estão prontos: basta preencher os códigos abaixo.
   Para ligar outra ferramenta no futuro, acrescente um item em OPCIONAIS:
     { id: "medicao",                        nome curto, sem espaço
       nome: "Medição",                      como aparece para a pessoa
       descricao: "Conta visitas às páginas.",
       scripts: ["https://..."],             só carregam depois do aceite
       iniciar: function () {},              opcional: roda depois do aceite
       cookies: ["_ga"] }                    começo do nome dos cookies a apagar
   Antes de publicar: libere o endereço na Content-Security-Policy (_headers),
   atualize a tabela em privacidade.html#cookies e aumente a VERSAO. */
(function () {
  "use strict";

  /* CÓDIGOS DE MEDIÇÃO: vazios = tudo desligado e sem aviso.
     Ao preencher, atualize no mesmo envio os textos de privacidade.html
     e o resumo de privacidade do index.html, que hoje dizem que não há medição. */
  var GOOGLE_ANALYTICS = ""; /* formato G-XXXXXXXXXX */
  var META_PIXEL = "";       /* só números */

  /* No formulário a pessoa digita CPF/CNPJ: nada de medição nessa página */
  var SEM_MEDICAO = /^\/formulario/.test(window.location.pathname);

  var OPCIONAIS = [];
  if (/^G-[A-Z0-9]+$/.test(GOOGLE_ANALYTICS)) OPCIONAIS.push({
    id: "medicao",
    nome: "Medição",
    descricao: "Google Analytics: conta visitas e mostra quais páginas são mais vistas.",
    scripts: ["https://www.googletagmanager.com/gtag/js?id=" + GOOGLE_ANALYTICS],
    iniciar: function () {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", GOOGLE_ANALYTICS, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_expires: 180 * 86400
      });
    },
    cookies: ["_ga"]
  });
  if (/^\d{8,20}$/.test(META_PIXEL)) OPCIONAIS.push({
    id: "marketing",
    nome: "Marketing",
    descricao: "Pixel da Meta: mede o resultado de anúncios no Facebook e no Instagram.",
    scripts: ["https://connect.facebook.net/pt_BR/fbevents.js"],
    iniciar: function () {
      var fbq = window.fbq = window._fbq = function () {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments); else fbq.queue.push(arguments);
      };
      fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
      fbq("set", "autoConfig", false, META_PIXEL); /* não lê botões nem campos */
      fbq("init", META_PIXEL);
      fbq("track", "PageView");
    },
    cookies: ["_fbp", "_fbc"]
  });
  var VERSAO = 1;
  var VALIDADE_DIAS = 180;

  var CHAVE = "fd_privacidade";
  var CHAVE_ANTIGA = "fd_cookie_consent";
  var POLITICA = "/privacidade.html#cookies";
  var carregadas = {};
  var painel = null;
  var origemDoFoco = null;

  /* ---------- Armazenamento ---------- */
  function apagarCookie(nome) {
    var fim = "=; Max-Age=0; Path=/";
    var partes = window.location.hostname.split(".");
    document.cookie = nome + fim;
    for (var i = 0; i < partes.length - 1; i++) document.cookie = nome + fim + "; Domain=" + partes.slice(i).join(".");
  }
  function apagarGuardado(chave) {
    try { window.localStorage.removeItem(chave); } catch (e) {}
  }
  function lerEscolha() {
    try {
      var dados = JSON.parse(window.localStorage.getItem(CHAVE));
      var idade = Date.now() - Date.parse(dados.data);
      if (dados.versao === VERSAO && Array.isArray(dados.categorias) && idade >= 0 && idade < VALIDADE_DIAS * 864e5) return dados;
    } catch (e) {}
    apagarGuardado(CHAVE);
    return null;
  }
  function permite(id) {
    var escolha = OPCIONAIS.length ? lerEscolha() : null;
    return !!escolha && escolha.categorias.indexOf(id) >= 0;
  }

  /* ---------- Scripts opcionais ---------- */
  function aplicar() {
    var recarregar = false;
    OPCIONAIS.forEach(function (categoria) {
      if (permite(categoria.id)) {
        if (SEM_MEDICAO || carregadas[categoria.id]) return;
        carregadas[categoria.id] = true;
        (categoria.scripts || []).forEach(function (endereco) {
          var script = document.createElement("script");
          script.src = endereco;
          script.async = true;
          document.head.appendChild(script);
        });
        if (categoria.iniciar) categoria.iniciar();
        return;
      }
      document.cookie.split("; ").forEach(function (item) {
        var nome = item.split("=")[0];
        if ((categoria.cookies || []).some(function (inicio) { return nome.indexOf(inicio) === 0; })) apagarCookie(nome);
      });
      if (carregadas[categoria.id]) recarregar = true;
    });
    /* Um script que já rodou só para de verdade com a página recarregada */
    if (recarregar) window.location.reload();
  }
  function salvar(categorias) {
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify({ versao: VERSAO, data: new Date().toISOString(), categorias: categorias }));
    } catch (e) {}
    fechar();
    aplicar();
    window.dispatchEvent(new CustomEvent("fd:cookie-consent"));
  }

  /* ---------- Painel ---------- */
  function estilos() {
    if (document.getElementById("fdCookieEstilos")) return;
    var estilo = document.createElement("style");
    estilo.id = "fdCookieEstilos";
    estilo.textContent = [
      ".fd-cookies{position:fixed;z-index:90;left:16px;right:16px;bottom:16px;box-sizing:border-box;max-width:720px;max-height:calc(100dvh - 120px);overflow:auto;margin:0 auto;padding:20px 22px;border:1px solid rgba(228,197,120,.45);border-radius:22px;background:#152130;color:rgba(255,255,255,.9);box-shadow:0 2px 6px rgba(2,6,12,.3),0 30px 60px -16px rgba(2,6,12,.75);font:400 .95rem/1.55 var(--corpo);}",
      ".fd-cookies h2{margin:0 0 6px;padding-right:44px;color:#e4c578;font:600 1.1rem/1.3 var(--titulo);letter-spacing:0;}",
      ".fd-cookies p{max-width:none;margin:0 0 12px;}",
      ".fd-cookies a{display:inline-block;padding-block:10px;color:#e4c578;font-weight:600;text-underline-offset:4px;}",
      ".fd-cookies :focus-visible{outline:3px solid #e4c578;outline-offset:3px;}",
      ".fd-cookies-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;border-radius:12px;background:none;color:#fff;font:400 1.5rem/1 var(--corpo);cursor:pointer;}",
      ".fd-cookies-acoes{display:flex;flex-wrap:wrap;gap:10px;}",
      ".fd-cookies-acoes button{flex:1 1 170px;min-height:48px;padding:10px 16px;border:1.5px solid #e4c578;border-radius:14px;background:transparent;color:#f3dca0;font:600 .95rem/1.2 var(--titulo);cursor:pointer;transition:background-color .18s ease,transform .16s ease;}",
      ".fd-cookies-acoes button:active{transform:scale(.97);}",
      ".fd-cookies-item{display:flex;align-items:flex-start;gap:12px;margin:0 0 10px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.07);cursor:pointer;}",
      ".fd-cookies-item input{flex:none;width:22px;height:22px;margin:1px 0 0;accent-color:#e4c578;}",
      ".fd-cookies-item strong{display:block;color:#fff;}",
      /* A página ganha espaço no fim e o botão do WhatsApp sobe: nada fica coberto */
      "body.cookie-banner-open{padding-bottom:var(--fd-cookies-altura,0px);}",
      "body.cookie-banner-open .whatsapp-float{bottom:calc(var(--fd-cookies-altura,0px) + 12px);}",
      "body.cookie-banner-open .fd-chat{visibility:hidden;}",
      "@media(hover:hover) and (pointer:fine){.fd-cookies-acoes button:hover{background:rgba(228,197,120,.16);}}",
      "@media(max-width:600px){.fd-cookies{left:12px;right:12px;bottom:12px;padding:18px;}.fd-cookies-acoes button{flex-basis:100%;}}",
      "@media(prefers-reduced-motion:no-preference){.fd-cookies{animation:fd-cookies-sobe .35s cubic-bezier(.23,1,.32,1);}@keyframes fd-cookies-sobe{from{opacity:0;transform:translateY(16px);}}}"
    ].join("");
    document.head.appendChild(estilo);
  }
  function medir() {
    if (painel) document.body.style.setProperty("--fd-cookies-altura", painel.offsetHeight + 28 + "px");
  }
  function fechar() {
    if (!painel) return;
    var tinhaFoco = painel.contains(document.activeElement);
    painel.remove();
    painel = null;
    document.body.classList.remove("cookie-banner-open");
    document.body.style.removeProperty("--fd-cookies-altura");
    if (tinhaFoco && origemDoFoco) origemDoFoco.focus({ preventScroll: true });
    origemDoFoco = null;
  }
  function montar(titulo, conteudo, comFechar) {
    estilos();
    if (!painel) {
      painel = document.createElement("section");
      painel.className = "fd-cookies";
      painel.id = "fdCookies";
      painel.setAttribute("role", "dialog");
      painel.setAttribute("aria-labelledby", "fdCookiesTitulo");
      painel.addEventListener("click", aoClicar);
      document.body.appendChild(painel);
      document.body.classList.add("cookie-banner-open");
    }
    painel.innerHTML = '<h2 id="fdCookiesTitulo" tabindex="-1">' + titulo + "</h2>" +
      (comFechar ? '<button type="button" class="fd-cookies-x" data-acao="fechar" aria-label="Fechar">&times;</button>' : "") + conteudo;
    medir();
  }
  function focarTitulo() { document.getElementById("fdCookiesTitulo").focus({ preventScroll: true }); }

  function mostrarInformacao() {
    montar("Cookies", "<p>Este site usa apenas armazenamento necessário para funcionar. Não usamos cookies de medição ou marketing.</p>" +
      '<a href="' + POLITICA + '">Ver a Política de Privacidade</a>', true);
  }
  function mostrarAviso() {
    montar("Sua privacidade", "<p>Podemos usar cookies opcionais? Eles só ligam se você aceitar, e o site funciona igual sem eles. " +
      '<a href="' + POLITICA + '">Ver a Política de Privacidade</a></p>' +
      '<div class="fd-cookies-acoes"><button type="button" data-acao="recusar">Recusar opcionais</button>' +
      '<button type="button" data-acao="gerenciar">Gerenciar</button>' +
      '<button type="button" data-acao="aceitar">Aceitar opcionais</button></div>', false);
  }
  function mostrarCategorias() {
    montar("Preferências de cookies",
      '<label class="fd-cookies-item"><input type="checkbox" checked disabled><span><strong>Necessários</strong>Fazem o site funcionar. Ficam sempre ligados.</span></label>' +
      OPCIONAIS.map(function (c) {
        return '<label class="fd-cookies-item"><input type="checkbox" value="' + c.id + '"' + (permite(c.id) ? " checked" : "") + "><span><strong>" + c.nome + "</strong>" + c.descricao + "</span></label>";
      }).join("") +
      '<a href="' + POLITICA + '">Ver a Política de Privacidade</a>' +
      '<div class="fd-cookies-acoes"><button type="button" data-acao="salvar">Salvar escolhas</button></div>', true);
  }
  function aoClicar(evento) {
    var botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    var acao = botao.getAttribute("data-acao");
    if (acao === "fechar") fechar();
    if (acao === "recusar") salvar([]);
    if (acao === "aceitar") salvar(OPCIONAIS.map(function (c) { return c.id; }));
    if (acao === "gerenciar") { mostrarCategorias(); focarTitulo(); }
    if (acao === "salvar") {
      salvar(Array.prototype.map.call(painel.querySelectorAll("input[value]:checked:not(:disabled)"), function (campo) { return campo.value; })
        .filter(function (id) { return OPCIONAIS.some(function (c) { return c.id === id; }); }));
    }
  }
  function abrirPeloBotao(botao) {
    var noFim = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (OPCIONAIS.length) mostrarCategorias(); else mostrarInformacao();
    origemDoFoco = botao;
    focarTitulo();
    /* Aberto pelo rodapé: sobe a página para os links continuarem à vista */
    var rodape = botao.closest("footer");
    if (noFim || rodape && rodape.getBoundingClientRect().bottom > window.innerHeight - painel.offsetHeight) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "auto" });
    }
  }

  function iniciar() {
    apagarCookie(CHAVE_ANTIGA);
    apagarGuardado(CHAVE_ANTIGA);
    if (!OPCIONAIS.length) apagarGuardado(CHAVE);

    document.addEventListener("click", function (evento) {
      var botao = evento.target.closest("[data-cookie-settings]");
      if (!botao) return;
      evento.preventDefault();
      abrirPeloBotao(botao);
    });
    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape") fechar(); /* fechar não vale como aceite */
    });
    window.addEventListener("resize", medir);

    if (OPCIONAIS.length) {
      if (lerEscolha()) aplicar(); else if (!SEM_MEDICAO) mostrarAviso();
    }
  }

  window.FDCookies = { permite: permite };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
