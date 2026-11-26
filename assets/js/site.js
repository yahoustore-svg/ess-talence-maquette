/* Le marché du coin, chez Rabah : interactions du site v2 (boutique, panier, motion), sans dépendance (qrcode.min.js sur deux pages) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OUVRE = 8, FERME = 20;
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const RACINE = (() => { const s = $('script[src$="assets/js/site.js"]'); return s ? s.getAttribute('src').replace('assets/js/site.js', '') : ''; })();
  const stock = {
    lire(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* navigation privée */ } },
  };
  const euros = n => n.toFixed(2).replace('.', ',') + ' €';

  /* Heure de Talence, ouvert ou fermé */
  function maintenant() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { jour: p.weekday, h: +p.hour, m: +p.minute };
  }
  function majOuvert() {
    const t = maintenant(), min = t.h * 60 + t.m, ouvert = min >= OUVRE * 60 && min < FERME * 60;
    const txt = ouvert ? `Ouvert, jusqu’à ${FERME} h` : (min < OUVRE * 60 ? `Fermé, ouvre à ${OUVRE} h` : `Fermé, ouvre demain à ${OUVRE} h`);
    $$('[data-ouvert]').forEach(el => { el.dataset.etat = ouvert ? 'ouvert' : 'ferme'; const s = $('span', el); if (s) s.textContent = txt; });
    $$('.horaires li[data-jour]').forEach(li => li.toggleAttribute('data-aujourdhui', li.dataset.jour === t.jour));
    $$('[data-heure]').forEach(el => { el.textContent = `${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}`; });
    $$('[data-date-jour]').forEach(el => { el.textContent = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); });
  }
  majOuvert(); setInterval(majOuvert, 30000);

  /* Menu mobile */
  const menu = $('#menu-mobile'), burger = $('.burger');
  if (menu && burger) {
    const fermer = () => { menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; burger.focus(); };
    burger.addEventListener('click', () => { menu.hidden = false; burger.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; $('.fermer', menu).focus(); });
    $('.fermer', menu).addEventListener('click', fermer);
    $$('a', menu).forEach(a => a.addEventListener('click', () => { menu.hidden = true; document.body.style.overflow = ''; }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) fermer(); });
  }

  /* ---------- Panier ---------- */
  const CLE = 'mdc-panier-v2';
  const lire = () => stock.lire(CLE, {});
  const qteTxt = (q, unite) => unite === 'kg' ? (q < 1 ? `${Math.round(q * 1000)} g` : `${String(q).replace('.', ',')} kg`) : String(q);
  const total = p => Object.values(p).reduce((s, x) => s + (x.prix || 0) * x.qte, 0);
  const ecrire = p => { stock.ecrire(CLE, p); majTout(); };
  function majTout() { majCompteurs(); rendreTiroir(); rendrePage(); }
  function majCompteurs(rebond = false) {
    const n = Object.keys(lire()).length;
    $$('[data-compteur]').forEach(el => { el.textContent = n; el.hidden = n === 0; if (rebond && !reduit) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' }); });
  }
  function ligneHTML(id, x) {
    return `<img src="${RACINE + x.img}" alt="" width="64" height="64" loading="lazy"><div class="ligne__info"><b>${x.nom}</b><span>${x.prix ? euros(x.prix) + ' ' + x.libelle : ''}</span>${x.note ? `<em>${x.note.replace(/</g, '&lt;')}</em>` : ''}</div><div class="qte qte--petit"><button type="button" data-ligne-moins="${id}" aria-label="Retirer">−</button><output>${qteTxt(x.qte, x.unite)}</output><button type="button" data-ligne-plus="${id}" aria-label="Ajouter">+</button></div><b class="ligne__prix">${x.prix ? euros(x.prix * x.qte) : ''}</b>`;
  }
  function brancherLignes(conteneur) {
    $$('[data-ligne-plus]', conteneur).forEach(b => b.addEventListener('click', () => { const p = lire(), x = p[b.dataset.lignePlus]; x.qte = +(x.qte + x.pas).toFixed(2); ecrire(p); }));
    $$('[data-ligne-moins]', conteneur).forEach(b => b.addEventListener('click', () => { const p = lire(), x = p[b.dataset.ligneMoins]; x.qte = +(x.qte - x.pas).toFixed(2); if (x.qte <= 0) delete p[b.dataset.ligneMoins]; ecrire(p); }));
  }
  function rendreTiroir() {
    const ul = $('[data-tiroir-lignes]'); if (!ul) return;
    const p = lire(), ids = Object.keys(p);
    $('[data-tiroir-vide]').hidden = ids.length > 0;
    ul.innerHTML = ids.map(id => `<li class="ligne">${ligneHTML(id, p[id])}</li>`).join('');
    $('[data-tiroir-total]').textContent = euros(total(p));
    $('.tiroir__pied').hidden = ids.length === 0;
    brancherLignes(ul);
  }
  function rendrePage() {
    const ul = $('#panier-page'); if (!ul) return;
    const p = lire(), ids = Object.keys(p);
    $('#panier-vide').hidden = ids.length > 0;
    $('#panier-total-bloc').hidden = $('#panier-note').hidden = ids.length === 0;
    const vid = $('#vider-commande'); if (vid) vid.hidden = ids.length === 0;
    const formBloc = $('#panier-form'), liens = $('#panier-liens');
    if (formBloc) formBloc.hidden = ids.length === 0;
    if (liens) liens.hidden = ids.length === 0;
    ul.innerHTML = ids.map(id => `<li class="ligne ligne--page">${ligneHTML(id, p[id])}<div class="ligne__precision"><label class="visuellement-cache" for="note-${id}">Précision pour ${p[id].nom}</label><input id="note-${id}" data-note="${id}" placeholder="Découpe, épaisseur, nombre de parts… (facultatif)" value="${(p[id].note || '').replace(/"/g, '&quot;')}"></div></li>`).join('');
    $('#panier-total').textContent = euros(total(p));
    brancherLignes(ul);
    $$('[data-note]', ul).forEach(i => i.addEventListener('change', () => { const q = lire(); if (q[i.dataset.note]) { q[i.dataset.note].note = i.value; stock.ecrire(CLE, q); rendreTiroir(); } }));
  }

  // Quantité choisie sur la carte avant l'ajout
  $$('[data-qte]').forEach(q => {
    const pas = +q.dataset.pas, un = q.dataset.unite, out = $('output', q);
    let v = un === 'kg' ? 1 : 1; q.dataset.valeur = v;
    const maj = () => { out.textContent = qteTxt(v, un); q.dataset.valeur = v; };
    $('.qte-plus', q).addEventListener('click', () => { v = +(v + pas).toFixed(2); maj(); });
    $('.qte-moins', q).addEventListener('click', () => { v = Math.max(pas, +(v - pas).toFixed(2)); maj(); });
  });
  // Ajouter : la photo vole jusqu'au panier
  function envol(depuis) {
    const cible = [...$$('[data-ouvrir-tiroir]')].find(el => el.offsetParent !== null);
    if (!depuis || !cible || reduit) return;
    const a = depuis.getBoundingClientRect(), b = cible.getBoundingClientRect();
    const c = depuis.cloneNode(true);
    Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 300, borderRadius: '12px', objectFit: 'cover', pointerEvents: 'none' });
    c.removeAttribute('srcset'); c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    c.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .45}px, ${dy * .45 - 120}px) scale(.45)`, opacity: .95, offset: .55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: .3 },
    ], { duration: 720, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = () => c.remove();
  }
  $$('[data-ajouter]').forEach(b => b.addEventListener('click', () => {
    const prod = JSON.parse(b.dataset.ajouter), zone = b.closest('.achat'), q = zone ? $('[data-qte]', zone) : null;
    const qte = q ? +q.dataset.valeur : prod.pas;
    const prec = $('[data-precision]'), note = prec && b.closest('.fiche') ? prec.value : '';
    const p = lire();
    if (p[prod.id]) { p[prod.id].qte = +(p[prod.id].qte + qte).toFixed(2); if (note) p[prod.id].note = note; }
    else p[prod.id] = { nom: prod.nom, prix: prod.prix, unite: prod.unite, libelle: prod.libelle, pas: prod.pas, qte, img: prod.img, note };
    stock.ecrire(CLE, p);
    const photo = b.closest('.carte-prod, .fiche, .colis, .course')?.querySelector('img');
    envol(photo);
    setTimeout(() => { majCompteurs(true); rendreTiroir(); rendrePage(); }, reduit ? 0 : 650);
    const t = $('span', b), avant = t.textContent; b.setAttribute('data-ajoute', ''); t.textContent = 'Ajouté';
    const st = $('#statut-commande'); if (st) st.textContent = `${prod.nom} ajouté au panier.`;
    setTimeout(() => { b.removeAttribute('data-ajoute'); t.textContent = avant; }, 1400);
  }));

  // Tiroir
  const tiroir = $('#tiroir');
  let dernierFocus = null;
  const ouvrirTiroir = () => { if (!tiroir) return; dernierFocus = document.activeElement; tiroir.hidden = false; requestAnimationFrame(() => tiroir.classList.add('ouvert')); document.body.style.overflow = 'hidden'; $('.tiroir__fermer', tiroir).focus(); };
  const fermerTiroir = () => { if (!tiroir || tiroir.hidden) return; tiroir.classList.remove('ouvert'); document.body.style.overflow = ''; setTimeout(() => { tiroir.hidden = true; }, reduit ? 0 : 320); if (dernierFocus) dernierFocus.focus(); };
  $$('[data-ouvrir-tiroir]').forEach(a => a.addEventListener('click', e => { if ($('#panier-page')) return; e.preventDefault(); ouvrirTiroir(); }));
  $$('[data-fermer-tiroir]').forEach(b => b.addEventListener('click', fermerTiroir));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fermerTiroir(); });
  majTout();

  // Page panier : jours, créneaux, message WhatsApp
  // Jours et créneaux réellement possibles : rien dans le passé, au moins 2 h de préparation
  const selJour = $('#retrait-jour'), selCren = $('#retrait-creneau');
  if (selJour && selCren) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' });
    const CRENEAUX = [8, 10, 12, 14, 16, 18], t = maintenant();
    const libre = (jour, h) => jour > 0 || h >= t.h + 2;
    for (let i = 0; i < 7; i++) {
      if (!CRENEAUX.some(h => libre(i, h))) continue;
      const d = new Date(Date.now() + i * 864e5), o = document.createElement('option');
      o.value = fmt.format(d); o.dataset.jour = i; o.textContent = (i === 0 ? 'Aujourd’hui, ' : i === 1 ? 'Demain, ' : '') + fmt.format(d); selJour.appendChild(o);
    }
    const majCren = () => {
      const i = +(selJour.selectedOptions[0]?.dataset.jour || 0);
      selCren.innerHTML = CRENEAUX.filter(h => libre(i, h)).map(h => `<option>${h} h – ${h + 2} h</option>`).join('');
    };
    selJour.addEventListener('change', majCren); majCren();
  }
  $$('[data-clic-pour]').forEach(b => b.addEventListener('click', () => { const c = $(b.dataset.clicPour); if (c) c.click(); }));
  const formCmd = $('#form-commande');
  if (formCmd) formCmd.addEventListener('submit', e => {
    e.preventDefault();
    const p = lire(), ids = Object.keys(p), err = $('#erreur-commande');
    if (!ids.length) { err.hidden = false; err.textContent = 'Votre panier est vide : ajoutez au moins un produit.'; return; }
    for (const c of $$('input[required],select[required]', formCmd)) if (!c.value.trim()) { err.hidden = false; err.textContent = `Pour envoyer, remplissez « ${$(`label[for="${c.id}"]`).textContent.trim()} ».`; c.focus(); return; }
    err.hidden = true;
    const f = new FormData(formCmd);
    const lignes = ids.map(id => `• ${qteTxt(p[id].qte, p[id].unite)}${p[id].unite === 'kg' ? '' : ' ×'} ${p[id].nom}${p[id].note ? ` (${p[id].note})` : ''}`);
    const msg = `Bonjour, je souhaite commander pour un retrait au marché du coin :\n${lignes.join('\n')}\n\nTotal estimé : ${euros(total(p))} (pesée au retrait)\nRetrait : ${f.get('jour')}, ${f.get('creneau')}\nNom : ${f.get('nom')}\nTéléphone : ${f.get('tel')}${f.get('message') ? `\nPrécision : ${f.get('message')}` : ''}\n\nPaiement au retrait. Merci !`;
    $('#message-wa').textContent = msg;
    $('#lien-wa').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    $('#fen-commande').showModal();
  });
  const copier = $('#copier-message');
  if (copier) copier.addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#message-wa').textContent); copier.textContent = 'Message copié'; } catch (e) { copier.textContent = 'Copie impossible, sélectionnez le texte'; } });
  $$('[data-fermer-fenetre]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  const vider = $('#vider-commande');
  if (vider) vider.addEventListener('click', () => ecrire({}));

  /* ---------- Recherche et tri dans une grille ---------- */
  const grille = $('[data-grille]');
  if (grille) {
    const cartes = $$('.carte-prod', grille), rech = $('[data-recherche]'), tri = $('[data-tri]'), compte = $('[data-compte]'), vide = $('[data-vide]');
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const appliquer = () => {
      const q = norm(rech ? rech.value.trim() : '');
      let n = 0;
      cartes.forEach(c => { const ok = !q || norm(c.dataset.nom).includes(q); c.hidden = !ok; if (ok) n++; });
      const ordre = tri ? tri.value : 'ordre';
      const triees = [...cartes].sort((a, b) => ordre === 'prix-asc' ? a.dataset.prix - b.dataset.prix : ordre === 'prix-desc' ? b.dataset.prix - a.dataset.prix : ordre === 'nom' ? a.dataset.nom.localeCompare(b.dataset.nom, 'fr') : a.dataset.ordre - b.dataset.ordre);
      triees.forEach(c => grille.appendChild(c));
      if (compte) compte.textContent = `${n} produit${n > 1 ? 's' : ''}`;
      if (vide) vide.hidden = n > 0;
    };
    if (rech) rech.addEventListener('input', appliquer);
    if (tri) tri.addEventListener('change', appliquer);
  }
  // Barre de rayons : ombre quand elle colle, pastille active visible
  const barre = $('[data-barre]');
  if (barre) {
    const actif = $('.pastilles [aria-current="page"]', barre);
    if (actif) actif.scrollIntoView({ block: 'nearest', inline: 'center' });
    const sentinelle = document.createElement('div'); barre.before(sentinelle);
    new IntersectionObserver(([e]) => barre.classList.toggle('colle', !e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(sentinelle);
  }

  /* ---------- Ouverture : le titre monte mot par mot ---------- */
  const titre = $('[data-mots]');
  if (titre && !reduit) {
    const morceaux = [];
    titre.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(t => morceaux.push(t.trim() ? `<span class="mot"><span>${t}</span></span>` : t));
      else morceaux.push(`<span class="mot"><span>${n.outerHTML}</span></span>`);
    });
    titre.innerHTML = morceaux.join('');
    $$('.mot > span', titre).forEach((s, i) => s.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 700, delay: 120 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  }

  /* ---------- Formulaires en étapes ---------- */
  $$('form[data-etapes]').forEach(form => {
    const etapes = $$('.etape', form), prog = $$('.progression li', form.parentElement);
    let i = 0;
    const montrer = n => {
      i = n; etapes.forEach((e, k) => { e.hidden = k !== n; });
      prog.forEach((li, k) => { li.toggleAttribute('data-fait', k < n); if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      const recap = $('.recap', etapes[n]);
      if (recap) { const f = new FormData(form), L = []; for (const [k, v] of f.entries()) { if (!v || k.startsWith('_')) continue; const lab = form.querySelector(`[name="${k}"]`)?.dataset.libelle || k; L.push(`${lab} : ${v}`); } recap.textContent = L.join('\n'); }
      const premier = etapes[n].querySelector('input,select,textarea'); if (premier && n > 0) premier.focus({ preventScroll: true });
    };
    $$('[data-suivant]', form).forEach(b => b.addEventListener('click', () => {
      const champs = $$('input,select,textarea', etapes[i]);
      let msg = $('.erreur-etape', etapes[i]);
      if (!msg) { msg = document.createElement('p'); msg.className = 'erreur-etape'; msg.setAttribute('role', 'alert'); b.closest('.nav-etapes').before(msg); }
      for (const c of champs) if (!c.checkValidity()) { const lab = c.type === 'radio' ? 'choisissez une option' : `remplissez « ${(form.querySelector(`label[for="${c.id}"]`)?.textContent || 'ce champ').trim()} »`; msg.textContent = `Pour continuer, ${lab}.`; msg.hidden = false; c.focus(); return; }
      msg.hidden = true; montrer(Math.min(i + 1, etapes.length - 1));
    }));
    $$('[data-precedent]', form).forEach(b => b.addEventListener('click', () => montrer(Math.max(i - 1, 0))));
    montrer(0);
  });
  $$('form[data-demo]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const merci = document.getElementById(form.dataset.demo), nom = (new FormData(form).get('nom') || '').toString().split(' ')[0];
    if (merci) { $$('[data-nom]', merci).forEach(s => { s.textContent = nom ? ` ${nom}` : ''; }); merci.hidden = false; form.hidden = true; const prog = form.parentElement.querySelector('.progression'); if (prog) prog.hidden = true; merci.focus(); }
  }));

  /* ---------- Carte de fidélité ---------- */
  function dessinerQR(el, texte) { if (el && typeof window.qrcode === 'function') { const q = window.qrcode(0, 'M'); q.addData(texte); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); } }
  function numeroCarte(tel) { let h = 0; for (const c of tel) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'MDC ' + String(h % 100000000).padStart(8, '0').replace(/(\d{4})(\d{4})/, '$1 $2'); }
  function remplirCartes(prenom, num) { $$('[data-carte-nom]').forEach(el => { el.textContent = prenom; }); $$('[data-carte-num]').forEach(el => { el.textContent = num; }); $$('[data-carte-qr]').forEach(el => dessinerQR(el, num)); }
  window.addEventListener('load', () => $$('[data-carte-qr]').forEach(el => dessinerQR(el, el.dataset.carteQr)));
  const formFid = $('#form-fidelite');
  if (formFid) formFid.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(formFid), prenom = (f.get('prenom') || '').toString().trim(), num = numeroCarte((f.get('tel') || '').toString());
    remplirCartes(prenom || 'Votre prénom', num); stock.ecrire('mdc-carte', { prenom, num });
    const t = $('#ma-carte-titre'); if (t) t.textContent = 'Votre carte est prête';
    const bloc = $('#ma-carte'); bloc.hidden = false; bloc.focus(); bloc.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' });
  });
  const tel = $('.telephone:not(.telephone--fixe)');
  if (tel) {
    const notif = $('.notif', tel), vue = $('.wallet-vue', tel);
    const textes = { promo: ['Le marché du coin', 'Ce week-end : brochettes marinées à prix doux, jusqu’à dimanche 20 h. Montrez votre carte en caisse.'], proche: ['Le marché du coin · à 100 m', 'Votre carte est prête : 4,50 € dans votre cagnotte.'], bienvenue: ['Carte ajoutée', 'Bienvenue ! Vos points commencent au prochain passage en caisse.'] };
    const montrerNotif = cle => { vue.removeAttribute('data-visible'); notif.removeAttribute('data-visible'); $('b', notif).textContent = textes[cle][0]; $('span', notif).textContent = textes[cle][1]; setTimeout(() => notif.setAttribute('data-visible', ''), 120); const st = $('#statut-demo'); if (st) st.textContent = `Notification affichée : ${textes[cle][1]}`; };
    $$('[data-demo-tel]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.demoTel === 'wallet') { notif.removeAttribute('data-visible'); vue.setAttribute('data-visible', ''); $$('.wallet-nom', vue).forEach(x => { x.textContent = b.dataset.wallet || 'Cartes'; }); setTimeout(() => { montrerNotif('bienvenue'); vue.setAttribute('data-visible', ''); }, 1400); tel.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' }); }
      else montrerNotif(b.dataset.demoTel);
    }));
  }

  /* ---------- Apparitions en cascade ---------- */
  const elems = $$('.apparait');
  if ('IntersectionObserver' in window && !reduit) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    elems.forEach((el, k) => { el.style.transitionDelay = `${(k % 4) * 50}ms`; io.observe(el); });
  } else elems.forEach(el => el.classList.add('vu'));

  /* Semaine en cours, année */
  $$('[data-semaine]').forEach(el => {
    const t = maintenant(), idx = JOURS.indexOf(t.jour), auj = new Date();
    const lundi = new Date(auj.getTime() - ((idx + 6) % 7) * 864e5), dim = new Date(lundi.getTime() + 6 * 864e5);
    const f = o => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...o });
    el.textContent = `du lundi ${f({ day: 'numeric' }).format(lundi)}${f({ month: 'long' }).format(lundi) !== f({ month: 'long' }).format(dim) ? ' ' + f({ month: 'long' }).format(lundi) : ''} au dimanche ${f({ day: 'numeric', month: 'long' }).format(dim)}`;
  });
  $$('[data-annee]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
