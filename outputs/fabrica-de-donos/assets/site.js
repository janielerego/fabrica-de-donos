(() => {
  'use strict';

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');

  if (menuButton && nav) {
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Abrir menu');
      nav.classList.remove('is-open');
      document.body.classList.remove('menu-open');
    };
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menuButton.focus();
      }
    });
  }

  document.querySelectorAll('[data-service]').forEach(link => {
    link.addEventListener('click', () => {
      const select = document.querySelector('#service');
      if (select) select.value = link.dataset.service;
    });
  });

  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Indicador discreto de leitura e estado da seção atual no menu.
  const progress = document.querySelector('.reading-progress');
  let scrollQueued = false;
  const updateReadingProgress = () => {
    if (!progress) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${maxScroll > 0 ? window.scrollY / maxScroll : 0})`;
    scrollQueued = false;
  };
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateReadingProgress);
  }, { passive: true });
  updateReadingProgress();

  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  if ('IntersectionObserver' in window && navLinks.length) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          const current = link.hash === `#${entry.target.id}`;
          link.classList.toggle('is-current', current);
          if (current) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-22% 0px -68% 0px' });
    navLinks.forEach(link => {
      const section = document.querySelector(link.hash);
      if (section) navObserver.observe(section);
    });
  }

  // Anime.js: animação de entrada e microinterações, respeitando a preferência por menos movimento.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.anime && !reduceMotion) {
    const heroItems = document.querySelectorAll('.hero-copy .eyebrow, .hero-copy h1, .hero-copy .hero-lede, .hero-copy .hero-actions, .hero-note');
    window.anime({
      targets: heroItems,
      opacity: [0, 1],
      translateY: [18, 0],
      delay: window.anime.stagger(90),
      duration: 680,
      easing: 'easeOutCubic'
    });
    window.anime({
      targets: '.hero-logo-frame',
      opacity: [0, 1],
      scale: [.96, 1],
      duration: 900,
      delay: 160,
      easing: 'easeOutExpo'
    });
    window.anime({
      targets: '.visual-stamp',
      translateY: [0, -5],
      duration: 1700,
      direction: 'alternate',
      loop: true,
      easing: 'easeInOutSine'
    });

    const revealItems = document.querySelectorAll('.metric, .audience-row, .service-card, .format-row, .about-copy, .process-step, .faq-list details, .contact-form');
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          window.anime({
            targets: entry.target,
            opacity: [0, 1],
            translateY: [22, 0],
            duration: 620,
            easing: 'easeOutCubic'
          });
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
      revealItems.forEach(item => revealObserver.observe(item));
    }

    document.querySelectorAll('.service-card').forEach(card => {
      const icon = card.querySelector('.card-icon');
      if (!icon) return;
      const animateIcon = active => window.anime({
        targets: icon,
        translateY: active ? -3 : 0,
        rotate: active ? 3 : 0,
        duration: 280,
        easing: 'easeOutCubic'
      });
      card.addEventListener('pointerenter', () => animateIcon(true));
      card.addEventListener('pointerleave', () => animateIcon(false));
      card.addEventListener('focusin', () => animateIcon(true));
      card.addEventListener('focusout', () => animateIcon(false));
    });

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('pointermove', event => {
          const bounds = card.getBoundingClientRect();
          const x = (event.clientX - bounds.left) / bounds.width - 0.5;
          const y = (event.clientY - bounds.top) / bounds.height - 0.5;
          card.style.transform = `perspective(1000px) rotateX(${(y * -2.2).toFixed(2)}deg) rotateY(${(x * 2.2).toFixed(2)}deg)`;
        });
        card.addEventListener('pointerleave', () => {
          card.style.transform = '';
        });
      });
    }
  }

  const form = document.querySelector('#contact-form');
  const status = document.querySelector('#form-status');
  const captchaSlot = document.querySelector('#captcha-slot');
  if (!form || !status || !captchaSlot) return;

  const say = (message, type = '') => {
    status.textContent = message;
    status.classList.toggle('is-success', type === 'success');
    status.classList.toggle('is-error', type === 'error');
  };

  let turnstileLoader;
  const loadTurnstile = () => {
    if (window.turnstile) return Promise.resolve();
    if (!turnstileLoader) {
      turnstileLoader = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Não foi possível carregar a verificação de segurança.'));
        document.head.append(script);
      });
    }
    return turnstileLoader;
  };

  const getCaptchaToken = async db => {
    const siteKey = await db.captchaSiteKey();
    if (!siteKey) return null;
    await loadTurnstile();
    captchaSlot.replaceChildren();
    return new Promise((resolve, reject) => {
      window.turnstile.render(captchaSlot, {
        sitekey: siteKey,
        callback: resolve,
        'error-callback': () => reject(new Error('A verificação não foi concluída. Tente novamente.')),
        'expired-callback': () => reject(new Error('A verificação expirou. Tente novamente.'))
      });
    });
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (form.elements._hp.value) return;

    if (!window.InnerData || typeof window.InnerData.client !== 'function') {
      say('O formulário não conseguiu iniciar. Atualize a página e tente novamente.', 'error');
      return;
    }

    const submit = form.querySelector('button[type="submit"]');
    const originalLabel = submit.innerHTML;
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Preparando o envio…';
    say('Enviando seu pedido…');

    try {
      const db = window.InnerData.client();
      const captchaToken = await getCaptchaToken(db);
      const data = {
        name: form.elements.name.value.trim(),
        company: form.elements.company.value.trim(),
        email: form.elements.email.value.trim(),
        whatsapp: form.elements.whatsapp.value.trim(),
        service: form.elements.service.value,
        message: form.elements.message.value.trim(),
        consent: form.elements.consent.checked
      };
      if (!data.company) delete data.company;
      if (!data.whatsapp) delete data.whatsapp;
      const result = captchaToken
        ? await db.table('contact_requests').create(data, { captchaToken })
        : await db.table('contact_requests').create(data);
      if (result) {
        const subject = `Novo pedido — ${data.service} | Fábrica de Donos`;
        const body = [
          `Nome: ${data.name}`,
          `Empresa: ${data.company || 'Não informada'}`,
          `E-mail de retorno: ${data.email}`,
          `WhatsApp: ${data.whatsapp || 'Não informado'}`,
          `Serviço: ${data.service}`,
          '',
          'Detalhes do projeto:',
          data.message,
          '',
          'Enviado pelo formulário do site Fábrica de Donos.'
        ].join(String.fromCharCode(10));
        const emailHref = `mailto:fabricadedonos.oficial@gmail.com?cc=${encodeURIComponent('liviarego.publiciade@gmail.com')}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        form.reset();
        captchaSlot.replaceChildren();
        status.replaceChildren(
          document.createTextNode('Pedido registrado. Para enviar também por e-mail, '),
          Object.assign(document.createElement('a'), { href: emailHref, textContent: 'abra a mensagem preparada' }),
          document.createTextNode(' e clique em Enviar no seu aplicativo de e-mail.')
        );
        status.classList.add('is-success');
        status.classList.remove('is-error');
      } else {
        say('Não foi possível confirmar o envio. Confira os dados e tente novamente.', 'error');
      }
    } catch (error) {
      console.error(error.status, error.code);
      if (error.status === 429) {
        say('Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.', 'error');
      } else if (error.message) {
        say(error.message, 'error');
      } else {
        say('Não foi possível enviar agora. Tente novamente em instantes.', 'error');
      }
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.innerHTML = originalLabel;
    }
  });
})();
