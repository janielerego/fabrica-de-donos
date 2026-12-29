/* Movimento da página inicial. Sem este arquivo, todo o conteúdo continua visível. */
(function () {
  "use strict";
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function slide(pill, el) {
    pill.style.width = el.offsetWidth + "px";
    pill.style.transform = "translateX(" + el.offsetLeft + "px)";
  }

  // Aba deslizante no menu: segue o mouse e volta para a seção que está na tela
  var nav = document.getElementById("navigation");
  if (nav) {
    var pill = document.createElement("span");
    pill.className = "nav-pill";
    pill.setAttribute("aria-hidden", "true");
    nav.insertBefore(pill, nav.firstChild);
    var links = all("a[href^='#']", nav);
    var current = null;
    var show = function (link) {
      pill.classList.toggle("on", !!link);
      if (link) slide(pill, link);
    };
    links.forEach(function (link) {
      link.addEventListener("pointerenter", function () { show(link); });
      link.addEventListener("focus", function () { show(link); });
      link.addEventListener("blur", function () { show(current); });
    });
    nav.addEventListener("pointerleave", function () { show(current); });
    window.addEventListener("resize", function () { show(current); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { show(current); });
    if (hasIO) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          current = links.filter(function (l) { return l.hash === "#" + entry.target.id; })[0] || null;
          show(current);
        });
      }, { rootMargin: "-45% 0px -54% 0px" });
      all("main > section[id]").forEach(function (section) { spy.observe(section); });
    }
  }

  // Aba deslizante nos serviços: filtra os cards; começa mostrando todos
  var list = document.querySelector(".service-list");
  if (list) {
    var cards = all(".service-card", list);
    var tabs = document.createElement("div");
    tabs.className = "tabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Filtrar serviços");
    var tabPill = document.createElement("span");
    tabPill.className = "tabs-pill";
    tabPill.setAttribute("aria-hidden", "true");
    tabs.appendChild(tabPill);
    var select = function (button, animate) {
      all("button", tabs).forEach(function (b) { b.setAttribute("aria-pressed", String(b === button)); });
      slide(tabPill, button);
      var n = 0;
      cards.forEach(function (card) {
        var visible = !button.dataset.grupo || card.dataset.grupo === button.dataset.grupo;
        card.hidden = !visible;
        if (!animate) return;
        card.classList.remove("rv", "rv-in");
        if (visible && !calm) {
          void card.offsetWidth;
          card.style.setProperty("--d", Math.min(n++, 3) * 70 + "ms");
          card.classList.add("rv", "rv-in");
        }
      });
      if (animate) {
        tabs.scrollTo({ left: button.offsetLeft - (tabs.clientWidth - button.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
      }
    };
    [["Todos", ""], ["Sites", "sites"], ["Mídia e shoppings", "rua"], ["Apoio local", "apoio"]].forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = item[0];
      button.dataset.grupo = item[1];
      button.addEventListener("click", function () { select(button, true); });
      tabs.appendChild(button);
    });
    list.parentNode.insertBefore(tabs, list);
    var pressed = function () { return tabs.querySelector("[aria-pressed='true']"); };
    select(tabs.querySelector("button"), false);
    window.addEventListener("resize", function () { slide(tabPill, pressed()); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { slide(tabPill, pressed()); });
  }

  // Luz dourada nos cards
  if (window.matchMedia("(hover: hover)").matches) {
    all(".card, .service-card, .step, .contact-links a").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var box = card.getBoundingClientRect();
        card.style.setProperty("--mx", event.clientX - box.left + "px");
        card.style.setProperty("--my", event.clientY - box.top + "px");
      });
    });
  }

  // Revelar ao rolar: só o que ainda está abaixo da tela
  if (hasIO && !calm) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("rv-in");
        reveal.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    all(".section-header, .offer-note, .card, .service-card, .step, .performance-list > div, .price-box, .faq-list details, .contact-links a, #contactForm").forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      var index = Array.prototype.indexOf.call(el.parentNode.children, el);
      if (!el.matches(".service-card, .faq-list details")) el.style.setProperty("--d", (index % 4) * 80 + "ms");
      el.classList.add("rv");
      reveal.observe(el);
    });
    document.addEventListener("animationend", function (event) {
      if (event.animationName === "revelar") event.target.classList.remove("rv", "rv-in");
    });

    // Números contando quando aparecem
    var count = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        count.unobserve(entry.target);
        var el = entry.target, text = el.textContent, goal = parseInt(text.match(/\d+/)[0], 10), start = null;
        var tick = function (now) {
          if (start === null) start = now;
          var p = Math.min((now - start) / 1100, 1);
          el.textContent = p === 1 ? text : text.replace(/\d+/, Math.round(goal * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: .6 });
    all(".numbers dt").forEach(function (dt) { if (/\d/.test(dt.textContent)) count.observe(dt); });
  }

  // Botão do contato: carrega e revela o resultado
  var form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("fd:enviado", function () {
      var button = form.querySelector("button[type='submit']");
      if (button.disabled) return;
      var label = button.textContent;
      button.disabled = true;
      button.classList.add("is-loading");
      button.textContent = "Abrindo o WhatsApp…";
      setTimeout(function () {
        button.classList.replace("is-loading", "is-done");
        button.textContent = "✓ Mensagem pronta";
      }, 900);
      setTimeout(function () {
        button.classList.remove("is-done");
        button.textContent = label;
        button.disabled = false;
      }, 3400);
    });
  }
})();
