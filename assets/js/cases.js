// Detail projektu je <dialog>, který se otevírá podle adresy (#proball).
// Funguje tak tlačítko Zpět i odkaz rovnou na projekt.

export function initCases(motion) {
  const cases = [...document.querySelectorAll('.case')];
  let pushed = false; // otevřel detail odkaz na téhle stránce? pak zavření = krok zpět

  const close = (dialog, instant) => {
    if (!dialog.open) return;
    dialog.querySelectorAll('video').forEach((v) => v.pause());
    if (instant || !motion) return dialog.close();
    dialog.classList.add('is-closing');
    setTimeout(() => { dialog.classList.remove('is-closing'); dialog.close(); }, 340);
  };

  const sync = () => {
    const id = location.hash.slice(1);
    const next = cases.find((c) => c.id === id);
    const open = cases.filter((c) => c.open && c !== next);
    if (next && !next.open) {
      next.classList.remove('is-closing');
      next.showModal();
      next.scrollTop = 0;
      document.body.style.overflow = 'hidden';
      // předchozí detail schovat, až ho nový překryje
      open.forEach((c) => setTimeout(() => close(c, true), motion ? 650 : 0));
    } else if (!next) {
      open.forEach((c) => close(c));
      document.body.style.overflow = '';
    }
  };

  const leave = () => {
    if (pushed) {
      const steps = pushed;
      pushed = 0;
      history.go(-steps);
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      sync();
    }
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) {
      e.preventDefault();
      leave();
      return;
    }
    const a = e.target.closest('a[href^="#"]');
    if (a && cases.some((c) => `#${c.id}` === a.getAttribute('href'))) pushed = (pushed || 0) + 1;
  });
  for (const c of cases) {
    c.addEventListener('cancel', (e) => {
      if (e.target !== c) return;
      e.preventDefault();
      leave();
    });
  }
  addEventListener('hashchange', sync);
  addEventListener('popstate', () => { if (!location.hash) pushed = 0; });
  sync();
}
