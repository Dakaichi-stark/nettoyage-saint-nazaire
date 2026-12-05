(() => {
  'use strict';

  // Année dynamique
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  // Menu burger
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu');
  if (burger && menu) {
    const setOpen = open => {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      menu.classList.toggle('open', open);
    };
    burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setOpen(false); burger.focus(); }
    });
  }

  // Scroll fluide (respecte prefers-reduced-motion) + décalage header via scroll-padding CSS
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id = link.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      history.pushState(null, '', id);
    });
  });

  // Apparition au scroll
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } });
    }, { threshold: .12 });
    items.forEach(el => io.observe(el));
  } else {
    items.forEach(el => el.classList.add('visible'));
  }

  // En-tête : fond au scroll
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Validation du formulaire
  const form = document.getElementById('devis-form');
  if (!form) return;
  const status = form.querySelector('.form-status');

  const rules = {
    name: v => v.trim().length >= 2 || 'Merci d\'indiquer votre nom.',
    phone: v => /^(?:(?:\+|00)33|0)\s?[1-9](?:[\s.-]?\d{2}){4}$/.test(v.trim()) || 'Numéro de téléphone invalide.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Adresse email invalide.',
    service: v => v !== '' || 'Choisissez une prestation.',
    message: v => v.trim().length >= 10 || 'Décrivez votre besoin (10 caractères minimum).',
    consent: (v, el) => el.checked || 'Votre accord est nécessaire pour traiter la demande.'
  };

  const check = el => {
    const rule = rules[el.name];
    if (!rule) return true;
    const res = rule(el.value, el);
    const field = el.closest('.field, .consent-field');
    const err = field && field.querySelector('.error');
    const ok = res === true;
    if (field) field.classList.toggle('invalid', !ok);
    el.setAttribute('aria-invalid', String(!ok));
    if (err) err.textContent = ok ? '' : res;
    return ok;
  };

  const fields = Array.from(form.elements).filter(el => rules[el.name]);
  fields.forEach(el => el.addEventListener('blur', () => check(el)));
  fields.forEach(el => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.className = 'form-status';
    status.textContent = '';
    const results = fields.map(check);
    if (results.includes(false)) {
      fields[results.indexOf(false)].focus();
      return;
    }
    const keyInput = form.querySelector('[name="access_key"]');
    if (!keyInput || keyInput.value.includes('VOTRE_CLE')) {
      status.classList.add('ko');
      status.textContent = 'Formulaire non configuré : appelez-nous au 06 68 86 91 91.';
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      const data = await res.json();
      if (data.success) {
        status.classList.add('ok');
        status.textContent = 'Merci ! Votre demande est envoyée, nous vous répondons sous 24h.';
        form.reset();
      } else { throw new Error(data.message); }
    } catch (err) {
      status.classList.add('ko');
      status.textContent = 'Une erreur est survenue. Appelez-nous au 06 68 86 91 91.';
    } finally { btn.disabled = false; }
  });
})();
