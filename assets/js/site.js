/* Le marché du coin, chez Rabah : interactions du site (sans dépendance, sauf qrcode.min.js sur la page fidélité) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OUVRE = 8, FERME = 20;
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const stock = {
    lire(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* navigation privée */ } },
  };

  /* Heure de Talence */
  function maintenant() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { jour: p.weekday, h: +p.hour, m: +p.minute };
  }
  function majOuvert() {
    const t = maintenant(), min = t.h * 60 + t.m, ouvert = min >= OUVRE * 60 && min < FERME * 60;
    const txt = ouvert ? `Ouvert, jusqu’à ${FERME} h` : (min < OUVRE * 60 ? `Fermé, ouvre à ${OUVRE} h` : `Fermé, ouvre demain à ${OUVRE} h`);
    $$('[data-ouvert]').forEach(el => { el.dataset.etat = ouvert ? 'ouvert' : 'ferme'; const s = $('span', el); if (s) s.textContent = txt; });
    $$('.horaires li[data-jour]').forEach(li => { if (li.dataset.jour === t.jour) li.setAttribute('data-aujourdhui', ''); else li.removeAttribute('data-aujourdhui'); });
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

  /* Vidéo d'accueil : version mobile ou ordinateur, rien si l'animation est réduite */
  const video = $('#video-fond');
  if (video) {
    const btn = $('.pause-video');
    if (reduit) { video.remove(); if (btn) btn.remove(); }
    else {
      const mobile = window.matchMedia('(max-width: 760px)').matches;
      video.poster = video.dataset[mobile ? 'afficheMobile' : 'afficheBureau'];
      video.src = video.dataset[mobile ? 'mobile' : 'bureau'];
      video.play().catch(() => {});
      if (btn) btn.addEventListener('click', () => {
        if (video.paused) { video.play(); btn.setAttribute('aria-label', 'Mettre la vidéo en pause'); btn.innerHTML = btn.dataset.pause; }
        else { video.pause(); btn.setAttribute('aria-label', 'Relancer la vidéo'); btn.innerHTML = btn.dataset.lecture; }
      });
    }
  }

  /* Commande (panier gardé dans le navigateur) */
  const CLE = 'mdc-commande';
  const lirePanier = () => stock.lire(CLE, {});
  const ecrirePanier = p => { stock.ecrire(CLE, p); majCompteurs(); rendrePanier(); };
  const fmtQte = (q, u) => u === 'kg' ? (q < 1 ? `${Math.round(q * 1000)} g` : `${String(q).replace('.', ',')} kg`) : `${q} ${u}${q > 1 && !/s$/.test(u) ? 's' : ''}`;
  function majCompteurs() {
    const n = Object.keys(lirePanier()).length;
    $$('[data-compteur]').forEach(el => { el.textContent = n; el.hidden = n === 0; });
  }
  function ajouter(prod) {
    const p = lirePanier(), pas = prod.pas || (prod.unite === 'kg' ? 0.5 : 1);
    if (p[prod.id]) p[prod.id].qte = +(p[prod.id].qte + pas).toFixed(2);
    else p[prod.id] = { nom: prod.nom, unite: prod.unite, pas, qte: prod.qte || pas, prix: prod.prix || null, note: '' };
    ecrirePanier(p);
  }
  $$('[data-ajouter]').forEach(b => b.addEventListener('click', () => {
    const prod = JSON.parse(b.dataset.ajouter); ajouter(prod);
    b.setAttribute('data-ajoute', ''); const t = b.querySelector('span'); const avant = t ? t.innerHTML : '';
    if (t) t.textContent = 'Ajouté à la commande';
    const statut = $('#statut-commande'); if (statut) statut.textContent = `${prod.nom} ajouté à votre commande.`;
    setTimeout(() => { b.removeAttribute('data-ajoute'); if (t) t.innerHTML = avant; }, 1800);
  }));
  function rendrePanier() {
    const liste = $('#panier'); if (!liste) return;
    const p = lirePanier(), ids = Object.keys(p);
    $('#panier-vide').hidden = ids.length > 0;
    const vid = $('#vider-commande'); if (vid) vid.hidden = ids.length === 0;
    liste.innerHTML = '';
    ids.forEach(id => {
      const it = p[id], li = document.createElement('li');
      li.innerHTML = `<div><b></b><div class="note"></div></div><div class="qte"><button type="button" aria-label="Retirer" data-moins>−</button><output></output><button type="button" aria-label="Ajouter" data-plus>+</button></div><div class="precision"><label class="visuellement-cache" for="note-${id}">Précision pour ${it.nom}</label><input id="note-${id}" placeholder="Découpe, épaisseur, nombre de parts… (facultatif)"></div>`;
      $('b', li).textContent = it.nom;
      $('.note', li).textContent = it.prix ? `Prix d’exemple : ${it.prix}` : 'Prix au comptoir, au poids';
      $('output', li).textContent = fmtQte(it.qte, it.unite);
      const inp = $('input', li); inp.value = it.note || '';
      inp.addEventListener('change', () => { const q = lirePanier(); if (q[id]) { q[id].note = inp.value; stock.ecrire(CLE, q); } });
      $('[data-plus]', li).addEventListener('click', () => { const q = lirePanier(); q[id].qte = +(q[id].qte + q[id].pas).toFixed(2); ecrirePanier(q); });
      $('[data-moins]', li).addEventListener('click', () => { const q = lirePanier(); q[id].qte = +(q[id].qte - q[id].pas).toFixed(2); if (q[id].qte <= 0) delete q[id]; ecrirePanier(q); });
      liste.appendChild(li);
    });
  }
  majCompteurs(); rendrePanier();

  // Jours et créneaux de retrait
  const selJour = $('#retrait-jour');
  if (selJour) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' });
    for (let i = 0; i < 7; i++) { const d = new Date(Date.now() + i * 864e5); const o = document.createElement('option'); o.value = fmt.format(d); o.textContent = (i === 0 ? 'Aujourd’hui, ' : i === 1 ? 'Demain, ' : '') + fmt.format(d); selJour.appendChild(o); }
  }
  const formCmd = $('#form-commande');
  if (formCmd) formCmd.addEventListener('submit', e => {
    e.preventDefault();
    const p = lirePanier(), ids = Object.keys(p), err = $('#erreur-commande');
    if (!ids.length) { err.hidden = false; err.textContent = 'Votre commande est vide : ajoutez au moins un produit.'; err.scrollIntoView({ block: 'center' }); return; }
    err.hidden = true;
    const f = new FormData(formCmd);
    const lignes = ids.map(id => `• ${fmtQte(p[id].qte, p[id].unite)} ${p[id].nom}${p[id].note ? ` (${p[id].note})` : ''}`);
    const msg = `Bonjour, je souhaite commander pour un retrait au marché du coin :\n${lignes.join('\n')}\n\nRetrait : ${f.get('jour')}, ${f.get('creneau')}\nNom : ${f.get('nom')}\nTéléphone : ${f.get('tel')}${f.get('message') ? `\nPrécision : ${f.get('message')}` : ''}\n\nPaiement au retrait. Merci !`;
    $('#message-wa').textContent = msg;
    $('#lien-wa').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    $('#fen-commande').showModal();
  });
  const copier = $('#copier-message');
  if (copier) copier.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#message-wa').textContent); copier.textContent = 'Message copié'; } catch (e) { copier.textContent = 'Copie impossible, sélectionnez le texte'; }
  });
  $$('[data-fermer-fenetre]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  const vider = $('#vider-commande');
  if (vider) vider.addEventListener('click', () => { ecrirePanier({}); });

  /* Filtres (bons plans) */
  $$('.filtres').forEach(bar => {
    const cible = $(bar.dataset.cible);
    $$('button', bar).forEach(b => b.addEventListener('click', () => {
      $$('button', bar).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $$('[data-rayon]', cible).forEach(c => { c.hidden = b.dataset.filtre !== 'tout' && c.dataset.rayon !== b.dataset.filtre; });
    }));
  });

  /* Formulaires en étapes */
  $$('form[data-etapes]').forEach(form => {
    const etapes = $$('.etape', form), prog = $$('.progression li', form.parentElement);
    let i = 0;
    const montrer = n => {
      i = n; etapes.forEach((e, k) => { e.hidden = k !== n; });
      prog.forEach((li, k) => { li.toggleAttribute('data-fait', k < n); if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      const recap = $('.recap', etapes[n]);
      if (recap) {
        const f = new FormData(form), L = [];
        for (const [k, v] of f.entries()) { if (!v || k.startsWith('_')) continue; const lab = form.querySelector(`[name="${k}"]`)?.dataset.libelle || k; L.push(`${lab} : ${v}`); }
        recap.textContent = L.join('\n');
      }
      const premier = etapes[n].querySelector('input,select,textarea'); if (premier && n > 0) premier.focus({ preventScroll: true });
    };
    $$('[data-suivant]', form).forEach(b => b.addEventListener('click', () => {
      const champs = $$('input,select,textarea', etapes[i]);
      let msg = $('.erreur-etape', etapes[i]);
      if (!msg) { msg = document.createElement('p'); msg.className = 'erreur-etape'; msg.setAttribute('role', 'alert'); b.closest('.nav-etapes').before(msg); }
      for (const c of champs) {
        if (!c.checkValidity()) {
          const lab = c.type === 'radio' ? 'choisissez une option' : `remplissez « ${(form.querySelector(`label[for="${c.id}"]`)?.textContent || 'ce champ').trim()} »`;
          msg.textContent = `Pour continuer, ${lab}.`; msg.hidden = false; c.focus(); return;
        }
      }
      msg.hidden = true;
      montrer(Math.min(i + 1, etapes.length - 1));
    }));
    $$('[data-precedent]', form).forEach(b => b.addEventListener('click', () => montrer(Math.max(i - 1, 0))));
    montrer(0);
  });
  /* Envois de démonstration (pas de serveur dans la maquette) */
  $$('form[data-demo]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const merci = document.getElementById(form.dataset.demo);
    const nom = (new FormData(form).get('nom') || '').toString().split(' ')[0];
    if (merci) { $$('[data-nom]', merci).forEach(s => { s.textContent = nom ? ` ${nom}` : ''; }); merci.hidden = false; form.hidden = true; const prog = form.parentElement.querySelector('.progression'); if (prog) prog.hidden = true; merci.focus(); }
  }));

  /* Carte de fidélité */
  const formFid = $('#form-fidelite');
  function dessinerQR(el, texte) {
    if (!el) return;
    if (typeof window.qrcode === 'function') { const q = window.qrcode(0, 'M'); q.addData(texte); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); }
  }
  function numeroCarte(tel) { let h = 0; for (const c of tel) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'MDC ' + String(h % 100000000).padStart(8, '0').replace(/(\d{4})(\d{4})/, '$1 $2'); }
  function remplirCartes(prenom, num) {
    $$('[data-carte-nom]').forEach(el => { el.textContent = prenom; });
    $$('[data-carte-num]').forEach(el => { el.textContent = num; });
    $$('[data-carte-qr]').forEach(el => dessinerQR(el, num));
  }
  $$('[data-carte-qr]').forEach(el => dessinerQR(el, el.dataset.carteQr));
  if (formFid) formFid.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(formFid), prenom = (f.get('prenom') || '').toString().trim(), num = numeroCarte((f.get('tel') || '').toString());
    remplirCartes(prenom || 'Votre prénom', num);
    stock.ecrire('mdc-carte', { prenom, num });
    const titre = $('#ma-carte-titre'); if (titre) titre.textContent = 'Votre carte est prête';
    const bloc = $('#ma-carte'); bloc.hidden = false; bloc.focus(); bloc.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' });
  });
  const dejaCarte = stock.lire('mdc-carte', null);
  if (dejaCarte && $('#ma-carte')) { remplirCartes(dejaCarte.prenom || 'Votre prénom', dejaCarte.num); const t = $('#ma-carte-titre'); if (t) t.textContent = 'Votre carte est prête'; }

  // Démonstration sur le téléphone
  const tel = $('.telephone');
  if (tel) {
    const notif = $('.notif', tel), vue = $('.wallet-vue', tel);
    const textes = {
      promo: ['Le marché du coin', 'Ce week-end : brochettes marinées à prix doux, jusqu’à dimanche 20 h. Montrez votre carte en caisse.'],
      proche: ['Le marché du coin · à 100 m', 'Votre carte est prête : 4,50 € dans votre cagnotte.'],
      bienvenue: ['Carte ajoutée', 'Bienvenue ! Vos points commencent au prochain passage en caisse.'],
    };
    const montrerNotif = cle => {
      vue.removeAttribute('data-visible'); notif.removeAttribute('data-visible');
      $('b', notif).textContent = textes[cle][0]; $('span', notif).textContent = textes[cle][1];
      setTimeout(() => notif.setAttribute('data-visible', ''), 120);
      const st = $('#statut-demo'); if (st) st.textContent = `Notification affichée : ${textes[cle][1]}`;
    };
    $$('[data-demo-tel]').forEach(b => b.addEventListener('click', () => {
      const d = b.dataset.demoTel;
      if (d === 'wallet') {
        notif.removeAttribute('data-visible'); vue.setAttribute('data-visible', '');
        $$('.wallet-nom', vue).forEach(x => { x.textContent = b.dataset.wallet || 'Cartes'; });
        setTimeout(() => { montrerNotif('bienvenue'); vue.setAttribute('data-visible', ''); }, 1400);
        tel.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
      } else montrerNotif(d);
    }));
  }

  /* Apparitions au défilement */
  const elems = $$('.apparait');
  if ('IntersectionObserver' in window && !reduit) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    elems.forEach((el, k) => { el.style.transitionDelay = `${(k % 4) * 60}ms`; io.observe(el); });
  } else elems.forEach(el => el.classList.add('vu'));

  /* Semaine en cours (bons plans) */
  $$('[data-semaine]').forEach(el => {
    const t = maintenant(), idx = JOURS.indexOf(t.jour), auj = new Date();
    const lundi = new Date(auj.getTime() - ((idx + 6) % 7) * 864e5), dim = new Date(lundi.getTime() + 6 * 864e5);
    const f = o => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...o });
    el.textContent = `du lundi ${f({ day: 'numeric' }).format(lundi)}${f({ month: 'long' }).format(lundi) !== f({ month: 'long' }).format(dim) ? ' ' + f({ month: 'long' }).format(lundi) : ''} au dimanche ${f({ day: 'numeric', month: 'long' }).format(dim)}`;
  });

  $$('[data-annee]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
