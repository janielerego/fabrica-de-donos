/* Estilo novo da Fábrica de Donos: JavaScript puro, sem biblioteca. */
(() => {
  'use strict';
  const temas = {
    inicio: 'escuro', 'para-quem': 'principal', 'performance-360': 'claro', 'como-funciona': 'escuro',
    duvidas: 'principal', contato: 'claro', politica: 'escuro',
    'topo-servico': 'claro', tecnologia: 'principal', tipos: 'claro', etapas: 'escuro', investimento: 'claro',
    'duvidas-sites': 'escuro', 'pedir-site': 'principal'
  };
  const secoes = Object.keys(temas).map((id) => document.getElementById(id)).filter(Boolean);
  if (!secoes.length) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const topo = document.querySelector('.header');
  const menu = document.getElementById('menuButton');
  const pecas = [];

  /* Página principal: título em duas cores */
  const h1 = document.querySelector('.hero h1');
  const fim = 'vender melhor em Fortaleza.';
  if (h1) {
    const texto = h1.textContent.replace(/\s+/g, ' ').trim();
    if (texto.endsWith(fim)) {
      const ouro = document.createElement('span');
      ouro.className = 'fd-ouro';
      ouro.textContent = fim;
      h1.replaceChildren(texto.slice(0, -fim.length), ouro);
    }
  }
  [['.janela-grande', -0.06], ['.pedido', -0.16]].forEach(([s, v]) => {
    const el = document.querySelector(s);
    if (el) pecas.push([el, v]);
  });

  /* Títulos palavra por palavra */
  if (!calmo && 'IntersectionObserver' in window) {
    const vigia = new IntersectionObserver((itens) => itens.forEach((item) => {
      if (!item.isIntersecting) return;
      item.target.classList.add('fd-on');
      vigia.unobserve(item.target);
    }), { threshold: 0.12 });
    document.querySelectorAll('.hero h1, #topo-servico h1, .section-header h2, .faq-layout h2, .contact-info h2').forEach((el) => {
      const leitor = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const textos = [];
      let i = 0;
      while (leitor.nextNode()) textos.push(leitor.currentNode);
      textos.forEach((no) => {
        const partes = document.createDocumentFragment();
        no.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (!t.trim()) { partes.append(' '); return; }
          const fora = document.createElement('span');
          const dentro = document.createElement('span');
          fora.className = 'fd-m';
          dentro.style.setProperty('--i', i++);
          dentro.textContent = t;
          fora.append(dentro);
          partes.append(fora);
        });
        no.replaceWith(partes);
      });
      vigia.observe(el);
    });
  }

  /* Cor do fundo, menu e flutuação ao rolar */
  let anterior = scrollY;
  let agendado = false;
  const rolar = () => {
    agendado = false;
    const y = Math.max(0, scrollY);
    const meio = innerHeight / 2;
    const atual = secoes.find((s) => { const r = s.getBoundingClientRect(); return r.top <= meio && r.bottom > meio; });
    if (atual) document.body.dataset.fd = temas[atual.id];
    if (topo && Math.abs(y - anterior) > 6) {
      const aberto = menu && menu.getAttribute('aria-expanded') === 'true';
      topo.classList.toggle('fd-some', !aberto && y > anterior && y > 200);
      anterior = y;
    }
    const flutua = !calmo && innerWidth > 860;
    if (y < innerHeight * 1.5) pecas.forEach(([p, v]) => p.style.setProperty('--d', `${flutua ? (y * v).toFixed(1) : 0}px`));
  };
  const agendar = () => { if (!agendado) { agendado = true; requestAnimationFrame(rolar); } };
  addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar, { passive: true });
  rolar();

  /* Botões: a cor nasce onde o mouse entra */
  document.querySelectorAll('.button').forEach((b) => ['pointerenter', 'pointerleave'].forEach((tipo) => b.addEventListener(tipo, (e) => {
    const c = b.getBoundingClientRect();
    b.style.setProperty('--x', `${e.clientX - c.left}px`);
    b.style.setProperty('--y', `${e.clientY - c.top}px`);
  })));
})();
