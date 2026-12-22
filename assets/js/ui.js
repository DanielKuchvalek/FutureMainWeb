// Kontaktní formulář a rok v patičce.

export function initUI() {
  // ---------- kontaktní formulář ----------
  const form = document.querySelector('[data-contact]');
  if (form) initContact(form);

  // ---------- rok v patičce ----------
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  initHeader();
  initWordmark();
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

// Nápis v patičce: písmena se pod kurzorem roztahují a okolní jim uhnou.
function initWordmark() {
  const box = document.querySelector('[data-wordmark]');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const BASE = 104;
  const rows = [...box.children].map((row) => {
    const letters = [...row.textContent].map((ch) => Object.assign(document.createElement('b'), { textContent: ch }));
    row.replaceChildren(...letters);
    return letters.map((el) => ({ el, w: BASE }));
  });
  const all = rows.flat();
  let raf = 0, point = null, wave = -1;

  const tick = () => {
    raf = 0;
    const wide = rows[0][0].el.offsetTop === rows[1][0].el.offsetTop;
    const groups = wide ? [all] : rows;
    const W = box.clientWidth;
    let busy = false;
    if (wave >= 0) { wave += 0.013; if (wave > 1.3) wave = -1; }
    for (const g of groups) {
      const boxes = g.map(({ el }) => el.getBoundingClientRect());
      const raw = g.map((l, i) => {
        const x = boxes[i].left + boxes[i].width / 2, y = boxes[i].top + boxes[i].height / 2;
        let near = 0;
        if (point) near = Math.exp(-(((x - point.x) / (W * 0.11)) ** 2 + ((y - point.y) / (boxes[i].height * 1.1)) ** 2));
        if (wave >= 0) near = Math.max(near, Math.exp(-((((x / W) - (wave - 0.15)) / 0.12) ** 2)));
        return BASE + near * 46;
      });
      // celková šířka řádku zůstává stejná
      const adv = boxes.map((b, i) => b.width / g[i].w);
      const total = adv.reduce((a, b) => a + b, 0) * BASE;
      const k = total / raw.reduce((a, r, i) => a + adv[i] * r, 0);
      g.forEach((l, i) => {
        const goal = Math.max(52, Math.min(150, raw[i] * k ** 1.6));
        l.w += (goal - l.w) * 0.14;
        if (Math.abs(goal - l.w) > 0.2) busy = true;
        l.el.style.fontStretch = `${l.w.toFixed(1)}%`;
      });
    }
    if (busy || wave >= 0) raf = requestAnimationFrame(tick);
  };
  const wake = () => { raf ||= requestAnimationFrame(tick); };
  if (matchMedia('(pointer: fine)').matches) {
    box.addEventListener('pointermove', (e) => { point = { x: e.clientX, y: e.clientY }; wake(); });
    box.addEventListener('pointerleave', () => { point = null; wake(); });
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { wave = 0; wake(); } }, { threshold: 0.6 }).observe(box);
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
      document.dispatchEvent(new CustomEvent('zprava-odeslana'));
    } catch (err) {
      status.classList.add('is-error');
      status.textContent = err.message || 'Zprávu se nepodařilo odeslat. Zkuste to prosím za chvíli znovu.';
    } finally {
      submit.removeAttribute('aria-busy');
      submit.textContent = 'Odeslat zprávu';
    }
  });
}
