(() => {
  const d = document;
  const fmt = n => Math.round(n).toLocaleString('cs-CZ').replace(/\s/g, ' ');

  /* hlavička po odscrollování */
  const hd = d.querySelector('.hd');
  const stin = () => hd && hd.classList.toggle('je-dole', scrollY > 8);
  addEventListener('scroll', stin, {passive: true}); stin();

  /* mobilní menu */
  const btn = d.querySelector('.hd__menu'), nav = d.getElementById('nav');
  if (btn && nav) {
    const zavri = () => { nav.classList.remove('je-otevrene'); btn.setAttribute('aria-expanded', 'false'); d.body.style.overflow = ''; };
    btn.addEventListener('click', () => {
      const ot = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(ot));
      nav.classList.toggle('je-otevrene', ot);
      d.body.style.overflow = ot ? 'hidden' : '';
      if (ot) nav.querySelector('a').focus();
    });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { zavri(); btn.focus(); } });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', zavri));
    matchMedia('(min-width:1021px)').addEventListener('change', zavri);
  }

  /* tunážní kalkulačka – sazby z ceníku AUTO UH Assist (bez DPH) */
  const k = d.querySelector('[data-kalk]');
  if (k) {
    const tridy = [...k.querySelectorAll('.osa__t')];
    const rng = k.querySelector('.kalk__rng'), num = k.querySelector('.kalk__num input');
    const out = k.querySelector('.kalk__cena span'), roz = k.querySelector('.kalk__rozpis');
    let akt = 0;
    const spocti = () => {
      const t = tridy[akt].dataset, km = Math.max(0, Math.min(999, parseInt(num.value, 10) || 0));
      const zakl = +t.zakl, vc = +t.vcetne, sazba = +t.km, navic = Math.max(0, km - vc);
      out.textContent = fmt(zakl + navic * sazba);
      roz.textContent = vc
        ? `Paušál ${fmt(zakl)} Kč včetně ${vc} km` + (navic ? ` + ${navic} km × ${sazba} Kč` : '')
        : `Výjezd ${fmt(zakl)} Kč + ${km} km × ${sazba} Kč`;
    };
    const vyber = (i, fokus) => {
      akt = i;
      tridy.forEach((b, j) => { b.setAttribute('aria-checked', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      if (fokus) tridy[i].focus();
      spocti();
    };
    tridy.forEach((b, i) => {
      b.addEventListener('click', () => vyber(i));
      b.addEventListener('keydown', e => {
        if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); vyber((i + 1) % tridy.length, true); }
        if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); vyber((i - 1 + tridy.length) % tridy.length, true); }
      });
    });
    rng.addEventListener('input', () => { num.value = rng.value; spocti(); });
    num.addEventListener('input', () => { rng.value = Math.min(+rng.max, parseInt(num.value, 10) || 0); spocti(); });
    vyber(0);
  }

  /* záložky ceníku */
  const zal = d.querySelectorAll('.zalozka');
  if (zal.length) {
    const ukaz = (z, fokus) => {
      zal.forEach(x => {
        const je = x === z;
        x.setAttribute('aria-selected', String(je)); x.tabIndex = je ? 0 : -1;
        d.getElementById(x.getAttribute('aria-controls')).hidden = !je;
      });
      if (fokus) z.focus();
    };
    zal.forEach((z, i) => {
      z.addEventListener('click', () => { ukaz(z); history.replaceState(null, '', '#' + z.dataset.kotva); });
      z.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') ukaz(zal[(i + 1) % zal.length], true);
        if (e.key === 'ArrowLeft') ukaz(zal[(i - 1 + zal.length) % zal.length], true);
      });
    });
    const h = location.hash.slice(1);
    const z0 = [...zal].find(z => z.dataset.kotva === h);
    if (z0) ukaz(z0);
  }

  /* formulář objednávky odtahu – odesílá se na rafadev.eu/api/web-poptavka (na web klienta jde podle Origin) */
  const f = d.querySelector('.form form');
  if (f) {
    const ENDPOINT = 'https://rafadev.eu/api/web-poptavka';
    const NAHLED = location.hostname === 'navrhy.rafadev.eu';
    f.addEventListener('submit', e => {
      e.preventDefault();
      let prvni = null;
      f.querySelectorAll('[required]').forEach(el => {
        const p = el.closest('.pole'), ok = el.value.trim() && (el.type !== 'tel' || el.value.replace(/\D/g, '').length >= 9);
        p.classList.toggle('pole--chyba', !ok);
        el.setAttribute('aria-invalid', String(!ok));
        if (!ok && !prvni) prvni = el;
      });
      if (prvni) { prvni.focus(); return; }
      const tl = f.querySelector('button[type=submit]'), puvodni = tl ? tl.innerHTML : '';
      if (tl) { tl.disabled = true; tl.textContent = 'Odesílám…'; }
      const fd = new FormData(f);
      fd.set('_gotcha', '');
      if (NAHLED) fd.set('_web', 'auto-uh-assist');
      const chyba = () => {
        if (tl) { tl.disabled = false; tl.innerHTML = puvodni; }
        let c = f.querySelector('.form__chyba');
        if (!c) { c = d.createElement('p'); c.className = 'form__chyba'; c.setAttribute('role', 'alert'); f.appendChild(c); }
        c.innerHTML = 'Odeslání se nepovedlo. Zavolejte nám prosím na <a href="tel:+420603416130">603 416 130</a>, dispečink je nonstop.';
      };
      fetch(ENDPOINT, { method: 'POST', body: fd }).then(r => r.json().catch(() => ({}))).then(j => {
        if (!j || j.ok === false || j.chyba) return chyba();
        f.closest('.form').classList.add('je-odeslano');
        f.closest('.form').querySelector('.form__hotovo').focus();
      }).catch(chyba);
    });
    f.querySelectorAll('[required]').forEach(el => el.addEventListener('input', () => el.closest('.pole').classList.remove('pole--chyba')));
  }
})();
