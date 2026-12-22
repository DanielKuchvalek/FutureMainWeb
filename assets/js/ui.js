// Hlavička, mobilní menu a kontaktní formulář.

export function initUI() {
  const root = document.documentElement;

  // ---------- hlavička ----------
  // Při rolování dolů uhne, při rolování nahoru se vrátí s podkladem.
  const header = document.querySelector('[data-header]');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    const top = y < 40;
    header.classList.toggle('is-solid', !top && (y < lastY || header.classList.contains('is-solid')));
    if (Math.abs(y - lastY) > 4 || top) {
      header.classList.toggle('is-hidden', !top && y > lastY);
      lastY = y;
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- mobilní menu ----------
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-nav]');
  const setMenu = (open) => {
    root.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    toggle.textContent = open ? 'Zavřít' : 'Menu';
    root.dispatchEvent(new CustomEvent('menu', { detail: open }));
    if (open) nav.querySelector('a')?.focus();
  };
  toggle.addEventListener('click', () => setMenu(!root.classList.contains('nav-open')));
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a') && root.classList.contains('nav-open')) setMenu(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('nav-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  // ---------- kontaktní formulář ----------
  const form = document.querySelector('[data-contact]');
  if (form) initContact(form);

  // ---------- rok v patičce ----------
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
}

function initContact(form) {
  const status = form.querySelector('[data-form-status]');
  const submit = form.querySelector('[data-submit]');
  const stamp = () => (form.elements.t.value = String(Math.floor(Date.now() / 1000)));
  stamp();

  const rules = {
    jmeno: (v) => v.trim().length >= 2 || 'Napište nám, jak vám máme říkat.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Zadejte e-mail ve tvaru jmeno@domena.cz.',
    zprava: (v) => v.trim().length >= 10 || 'Napište nám aspoň pár slov (alespoň 10 znaků).',
  };

  const setError = (name, message) => {
    const input = form.elements[name];
    const field = input.closest('.field');
    field.classList.toggle('is-invalid', !!message);
    input.setAttribute('aria-invalid', String(!!message));
    field.querySelector('.field__error').textContent = message || '';
  };

  const check = (name) => {
    const result = rules[name](form.elements[name].value);
    setError(name, result === true ? '' : result);
    return result === true;
  };

  for (const name of Object.keys(rules)) {
    form.elements[name].addEventListener('blur', () => {
      if (form.elements[name].value) check(name);
    });
  }
  form.addEventListener('input', (e) => {
    const name = e.target.name;
    if (rules[name] && e.target.closest('.field').classList.contains('is-invalid')) check(name);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'form__status';
    status.textContent = '';
    const valid = Object.keys(rules).map(check);
    if (valid.includes(false)) {
      form.querySelector('.is-invalid input, .is-invalid textarea')?.focus();
      return;
    }

    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Odesílám…';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        if (data.field && rules[data.field]) setError(data.field, data.error);
        throw new Error(data.error || '');
      }
      const email = form.elements.email.value.trim();
      form.reset();
      stamp();
      status.classList.add('is-ok');
      status.textContent = `Zpráva odeslána. Ozveme se vám na ${email}.`;
    } catch (err) {
      status.classList.add('is-error');
      status.textContent = err.message || 'Zprávu se nepodařilo odeslat. Zkuste to prosím za chvíli znovu.';
    } finally {
      submit.removeAttribute('aria-busy');
      submit.textContent = 'Odeslat zprávu';
    }
  });
}
