/* Estilo novo da Fábrica de Donos: JavaScript puro, sem biblioteca. */
(() => {
  'use strict';
  const temas = {
    inicio: 'escuro', 'para-quem': 'principal', servicos: 'claro', 'performance-360': 'claro', 'como-funciona': 'escuro',
    'por-que': 'principal', duvidas: 'escuro', contato: 'claro', politica: 'escuro',
    'topo-servico': 'claro', tecnologia: 'principal', tipos: 'claro', etapas: 'escuro', investimento: 'claro',
    'duvidas-sites': 'escuro', 'pedir-site': 'principal'
  };
  const secoes = Object.keys(temas).map((id) => document.getElementById(id)).filter(Boolean);
  if (!secoes.length) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const topo = document.querySelector('.header');
  const menu = document.getElementById('menuButton');
  const pecas = [];

  /* Página principal: título em duas cores e peças flutuantes */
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
  const figura = document.querySelector('.hero-logo');
  const logo = figura && (figura.querySelector('picture') || figura.querySelector('img'));
  if (logo) {
    const palco = document.createElement('div');
    palco.className = 'fd-palco';
    /* Troque os dois <svg> por <img> quando tiver fotos reais */
    palco.innerHTML = `<div class="fd-p1"><div class="fd-q fd-lg"></div></div>
<div class="fd-p2"><div class="fd-q"><svg viewBox="0 0 360 210" role="img" aria-label="Ilustração de ônibus com anúncio"><path fill="#a7c4e0" d="M0 0h360v210H0z"/><path fill="#5b8dbe" opacity=".55" d="M0 92h34V52h44v40h22V30h50v62h34V60h46v32h28V40h52v52h50v80H0z"/><path fill="#1e3a5f" d="M0 170h360v40H0z"/><path class="fd-pista" stroke="#e4c578" stroke-width="4" stroke-dasharray="26 18" d="M0 192h360"/><g class="fd-bus"><rect x="36" y="58" width="288" height="110" rx="16" fill="#fff"/><path fill="#0f172a" d="M50 72h38v34H50zM94 72h38v34H94zM138 72h38v34h-38zM182 72h38v34h-38zM226 72h38v34h-38zM272 72h40v62h-40z"/><rect x="50" y="116" width="210" height="36" rx="6" fill="#e4c578"/><text x="155" y="140" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="18" fill="#0f172a">SUA MARCA AQUI</text><g fill="#0f172a"><circle cx="92" cy="170" r="18"/><circle cx="264" cy="170" r="18"/></g><g fill="#eaf2fa"><circle cx="92" cy="170" r="7"/><circle cx="264" cy="170" r="7"/></g></g></svg></div></div>
<div class="fd-p3"><div class="fd-q"><svg viewBox="0 0 120 220" role="img" aria-label="Ilustração de página no celular"><path fill="#0f172a" d="M0 0h120v220H0z"/><rect x="6" y="6" width="108" height="208" rx="10" fill="#fff"/><path fill="#1e3a5f" d="M6 16a10 10 0 0 1 10-10h88a10 10 0 0 1 10 10v74H6z"/><path stroke="#fff" stroke-width="6" stroke-linecap="round" d="M20 36h66M20 50h46"/><rect x="18" y="64" width="62" height="15" rx="7.5" fill="#e4c578"/><path fill="#eaf2fa" d="M18 102h38v40H18zM64 102h38v40H64z"/><path stroke="#a7c4e0" stroke-width="5" stroke-linecap="round" d="M20 156h78M20 168h56"/><rect class="fd-zap" x="18" y="184" width="84" height="18" rx="9" fill="#25d366"/></svg></div></div>
<div class="fd-p4"><div class="fd-tag">+800 ônibus em Fortaleza</div></div>`;
    palco.querySelector('.fd-lg').append(logo);
    figura.replaceChildren(palco);
    if (!calmo) {
      /* Movimento das peças: segue o mouse, para fora da tela e tem botão de pausa */
      palco.classList.add('fd-vivo');
      const pausa = document.createElement('button');
      pausa.type = 'button';
      pausa.className = 'fd-pausa';
      pausa.textContent = 'Pausar movimento';
      pausa.addEventListener('click', () => {
        const parado = palco.classList.toggle('fd-parado');
        pausa.textContent = parado ? 'Continuar movimento' : 'Pausar movimento';
        if (parado) mirar(0, 0);
      });
      figura.append(pausa);
      const mirar = (x, y) => {
        palco.style.setProperty('--mx', x.toFixed(2));
        palco.style.setProperty('--my', y.toFixed(2));
      };
      const capa = figura.closest('.hero');
      capa.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || palco.classList.contains('fd-parado')) return;
        const c = palco.getBoundingClientRect();
        const lim = (v) => Math.max(-1, Math.min(1, v));
        mirar(lim((e.clientX - c.left - c.width / 2) / c.width), lim((e.clientY - c.top - c.height / 2) / c.height));
      });
      capa.addEventListener('pointerleave', () => mirar(0, 0));
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([i]) => palco.classList.toggle('fd-fora', !i.isIntersecting)).observe(palco);
      }
    }
    [-0.06, -0.14, -0.22, -0.18].forEach((v, i) => pecas.push([palco.children[i], v]));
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
