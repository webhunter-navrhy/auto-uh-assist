/* Galerie zásahů + správa. Fotky a popisky jsou v cloudu (rafadev.eu/api/galerie), vestavěné fotky v HTML zůstávají jako úvodní. */
(function () {
  'use strict';
  const API = 'https://rafadev.eu/api/galerie', W = 'auh';
  const d = document, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const foto = id => API + '?w=' + W + '&foto=' + encodeURIComponent(id);

  /* veřejná galerie – nahrané fotky se přidají před vestavěné */
  const gal = d.querySelector('[data-galerie]');
  if (gal) {
    fetch(API + '?w=' + W).then(r => r.json()).then(j => {
      const p = (j && j.polozky) || [];
      gal.insertAdjacentHTML('afterbegin', p.map(x => '<figure class="gal__p"><img src="' + foto(x.id) + '" alt="' + esc(x.nazev) + '" loading="lazy"><figcaption><b>' + esc(x.nazev) + '</b>' + (x.popis ? '<span>' + esc(x.popis) + '</span>' : '') + '</figcaption></figure>').join(''));
    }).catch(() => {});
  }

  /* administrace */
  const adm = d.querySelector('[data-admin]');
  if (!adm) return;
  const login = adm.querySelector('[data-login]'), panel = adm.querySelector('[data-panel]'), seznam = adm.querySelector('[data-seznam]');
  const zp = adm.querySelector('[data-zprava]'), zpl = adm.querySelector('[data-zprava-login]');
  let heslo = sessionStorage.getItem('auh-h') || '';

  const volej = (akce, extra, soubor) => {
    const fd = new FormData();
    fd.set('w', W); fd.set('heslo', heslo); fd.set('akce', akce);
    Object.entries(extra || {}).forEach(([k, v]) => fd.set(k, v));
    if (soubor) fd.set('foto', soubor, 'foto.jpg');
    return fetch(API, { method: 'POST', body: fd }).then(r => r.json().catch(() => ({ chyba: 'Chyba spojení.' })));
  };
  const vykresli = p => {
    seznam.innerHTML = p.length ? p.map(x => '<div class="adm__pol" data-id="' + esc(x.id) + '"><img src="' + foto(x.id) + '" alt="" loading="lazy"><div><input class="adm__n" value="' + esc(x.nazev) + '" maxlength="120" aria-label="Název"><textarea class="adm__p" maxlength="600" aria-label="Popisek">' + esc(x.popis || '') + '</textarea><div class="adm__tl"><button class="btn btn--line" type="button" data-uloz>Uložit text</button><button class="btn btn--line" type="button" data-smaz>Smazat</button></div></div></div>').join('') : '<p>Zatím jste nenahráli žádnou fotku.</p>';
  };
  const otevri = p => { login.hidden = true; panel.hidden = false; vykresli(p); };

  const over = () => volej('over').then(j => {
    if (j.ok) { sessionStorage.setItem('auh-h', heslo); otevri(j.polozky); } else { sessionStorage.removeItem('auh-h'); zpl.textContent = j.chyba || 'Nepovedlo se.'; }
  });
  if (heslo) over();
  login.addEventListener('submit', e => { e.preventDefault(); heslo = d.getElementById('a-heslo').value; if (!heslo) return; zpl.textContent = ''; over(); });
  adm.querySelector('[data-odhlasit]').addEventListener('click', () => { sessionStorage.removeItem('auh-h'); location.reload(); });

  /* zmenšení na ~1600 px, JPEG */
  const zmensi = f => new Promise((ok, ko) => {
    const im = new Image(), u = URL.createObjectURL(f);
    im.onload = () => {
      const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = d.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => b ? ok(b) : ko(), 'image/jpeg', 0.85); URL.revokeObjectURL(u);
    };
    im.onerror = ko; im.src = u;
  });
  adm.querySelector('[data-pridat]').addEventListener('submit', e => {
    e.preventDefault();
    const inp = d.getElementById('a-foto'), f = inp.files[0];
    if (!f) { zp.textContent = 'Vyberte fotku.'; return; }
    zp.textContent = 'Nahrávám…';
    zmensi(f).then(b => volej('pridat', { nazev: d.getElementById('a-nazev').value, popis: d.getElementById('a-popis').value }, b)).then(j => {
      if (j.ok) { zp.textContent = 'Hotovo, fotka je v galerii.'; e.target.reset(); vykresli(j.polozky); } else zp.textContent = j.chyba || 'Nepovedlo se.';
    }).catch(() => { zp.textContent = 'Tuhle fotku se nepodařilo zpracovat, zkuste jinou JPEG.'; });
  });
  seznam.addEventListener('click', e => {
    const pol = e.target.closest('.adm__pol'); if (!pol) return;
    const id = pol.dataset.id;
    if (e.target.matches('[data-smaz]')) { if (confirm('Opravdu smazat tuhle fotku?')) volej('smazat', { id }).then(j => j.ok ? vykresli(j.polozky) : alert(j.chyba || 'Nepovedlo se.')); }
    if (e.target.matches('[data-uloz]')) volej('upravit', { id, nazev: pol.querySelector('.adm__n').value, popis: pol.querySelector('.adm__p').value }).then(j => { e.target.textContent = j.ok ? 'Uloženo ✓' : 'Chyba'; setTimeout(() => e.target.textContent = 'Uložit text', 1800); });
  });
})();
