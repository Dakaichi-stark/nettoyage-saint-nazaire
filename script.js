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
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      delete payload.consent;
      const res = await fetch('https://formsubmit.co/ajax/serviceprosaintnazaire@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.success === true || data.success === 'true')) {
        status.classList.add('ok');
        status.textContent = 'Votre demande de devis a bien été envoyée. Nous vous recontactons sous 24h.';
        form.reset();
        fields.forEach(el => { el.removeAttribute('aria-invalid'); const f = el.closest('.field, .consent-field'); if (f) f.classList.remove('invalid'); });
      } else {
        status.classList.add('ko');
        status.textContent = data.message || 'L\'envoi a échoué. Réessayez ou appelez-nous au 06 68 86 91 91.';
      }
    } catch (err) {
      status.classList.add('ko');
      status.textContent = 'Problème de connexion. Appelez-nous au 06 68 86 91 91.';
    } finally { btn.disabled = false; }
  });
})();
