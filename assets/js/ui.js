// Kontaktní formulář a rok v patičce.

export function initUI() {
  // ---------- kontaktní formulář ----------
  const form = document.querySelector('[data-contact]');
  if (form) initContact(form);

  // ---------- rok v patičce ----------
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  initHeader();
}

// Hlavička: na úvodní scéně průhledná, dál se schová při cestě dolů a vrátí při cestě nahoru.
function initHeader() {
  const header = document.querySelector('[data-header]');
  const show = document.querySelector('[data-show]');
  const zones = [...document.querySelectorAll('[data-tone]')];
  let last = scrollY;
  const read = () => {
    const y = scrollY, end = show.getBoundingClientRect().bottom;
    const over = end < 60;
    header.classList.toggle('is-over', over);
    if (over) {
      const zone = zones.find((z) => z.getBoundingClientRect().bottom > 40);
      if (zone) header.dataset.now = zone.dataset.tone;
    }
    if (Math.abs(y - last) > 4 || !over) {
      header.classList.toggle('is-away', end < innerHeight * 0.75 && y > last && !header.contains(document.activeElement));
      last = y;
    }
  };
  addEventListener('scroll', read, { passive: true });
  read();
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
      form.classList.add('is-sent');
      status.classList.add('is-ok');
      status.textContent = `Děkujeme, zpráva je u nás. Ozveme se vám na ${email}.`;
    } catch (err) {
      status.classList.add('is-error');
      status.textContent = err.message || 'Zprávu se nepodařilo odeslat. Zkuste to prosím za chvíli znovu.';
    } finally {
      submit.removeAttribute('aria-busy');
      submit.textContent = 'Odeslat zprávu';
    }
  });
}
