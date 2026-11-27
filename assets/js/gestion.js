/* Le marché du coin : espace de gestion (démonstration). Lit et écrit les données de magasin.js ; le site public les relit. */
(() => {
  const M = window.MDC;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const PAGE = document.body.dataset.page;
  const RACINE = (() => { const s = $('script[src$="assets/js/gestion.js"]'); return s ? s.getAttribute('src').replace('assets/js/gestion.js', '') : '../'; })();
  if (!M) return;
  let E = M.etat();
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = M.euros;
  const eurRond = n => Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ') + ' €';
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  const RAY = Object.fromEntries(M.CAT.rayons.map(r => [r.slug, r]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const jourCourt = t => new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(t));
  const dateLongue = t => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(t)).replace(/(^|s)1 /, '$11er ');
  const heure = t => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(t));
  const debutJour = k => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - k); return d.getTime(); };
  const joursEntre = t => Math.round((debutJour(0) - M.minuit(new Date(t).getTime())) / M.JOUR);
  const quand = t => { const j = joursEntre(t); return j === 0 ? `aujourd’hui à ${heure(t)}` : j === 1 ? `hier à ${heure(t)}` : `${jourCourt(t)}, ${heure(t)}`; };
  const ilYa = t => { const j = joursEntre(t); return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`; };
  const qteTxt = (q, unite) => unite === 'kg' ? (q < 1 ? `${Math.round(q * 1000)} g` : `${String(+q.toFixed(2)).replace('.', ',')} kg`) : `${String(+q.toFixed(2)).replace('.', ',')}`;
  const qteVendue = (q, unite) => unite === 'kg' ? qteTxt(q, 'kg') + ' vendus' : `${qteTxt(q)} vendu${q > 1 ? 's' : ''}`;
  const dateIso = d => M.iso(d);
  const plusJours = (k, base = Date.now()) => { const d = new Date(base); d.setDate(d.getDate() + k); return dateIso(d); };
  const dateDe = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const telWa = t => { let d = String(t || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '33' + d.slice(1); return d.length >= 11 ? d : ''; };
  const telSur = t => String(t || '').replace(/\D/g, '').length >= 10;
  const telecharger = (nom, contenu, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };

  function toast(msg, erreur = false) {
    const t = $('#g-toast'); if (!t) return;
    t.textContent = msg; t.classList.toggle('erreur', erreur); t.hidden = false;
    clearTimeout(toast.m); toast.m = setTimeout(() => { t.hidden = true; }, 3600);
  }
  function sauver(msg) {
    const ok = M.sauver(E);
    if (!ok) toast('La mémoire du navigateur est pleine : retirez une photo ou remettez la démonstration à zéro.', true);
    else if (msg) toast(msg);
    majNav(); return ok;
  }
  const nomClient = v => v.client ? (M.client(E, v.client)?.nom || 'Client') : (v.nomLibre || 'Client sans carte');
  const produitsTous = () => M.produits(E);
  const prodParId = () => new Map(produitsTous().map(p => [p.id, p]));

  /* ---------- Cadre commun ---------- */
  $$('[data-date-jour]').forEach(el => { el.textContent = cap(dateLongue(Date.now())); });
  $$('[data-heure]').forEach(el => { el.textContent = heure(Date.now()); });
  let qui = 'Rabah'; try { qui = sessionStorage.getItem('mdc-session') || qui; } catch (e) { /* navigation privée */ }
  $$('[data-g-qui]').forEach(el => { el.textContent = cap(qui); });
  $$('[data-deconnexion]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.removeItem('mdc-session'); } catch (e) { /* rien */ } }));
  function majNav() {
    const nb = { commandes: E.ventes.filter(v => v.canal === 'retrait' && ['recue', 'preparation'].includes(v.statut)).length, demandes: E.demandes.filter(d => d.statut === 'nouvelle').length };
    $$('[data-compte-nav]').forEach(b => { const n = nb[b.dataset.compteNav]; b.hidden = !n; b.textContent = n || ''; b.setAttribute('aria-label', n ? `${n} à traiter` : ''); });
  }
  majNav();
  const burger = $('.g-burger'), cote = $('#g-cote'), fondMenu = $('[data-fermer-menu]');
  if (burger && cote) {
    const ouvrirMenu = o => { cote.classList.toggle('g-cote--ouvert', o); burger.setAttribute('aria-expanded', String(o)); fondMenu.hidden = !o; };
    burger.addEventListener('click', () => ouvrirMenu(!cote.classList.contains('g-cote--ouvert')));
    fondMenu.addEventListener('click', () => ouvrirMenu(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') ouvrirMenu(false); });
  }
  $$('[data-ouvrir]').forEach(b => b.addEventListener('click', () => { const d = $('#' + b.dataset.ouvrir); if (d) d.showModal(); }));
  document.addEventListener('click', e => { const f = e.target.closest('[data-fermer-fen]'); if (f) f.closest('dialog')?.close(); });
  $$('dialog.g-fen').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  const filtre = cle => $(`[data-filtres="${cle}"] [aria-pressed="true"]`)?.dataset.filtre;
  // L'onglet déjà choisi ne fait rien quand on le reclique : c'est voulu (data-bouton-ok)
  function presser(cle, valeur) {
    $$(`[data-filtres="${cle}"] button`).forEach(x => { const oui = x.dataset.filtre === valeur; x.setAttribute('aria-pressed', String(oui)); x.toggleAttribute('data-bouton-ok', oui); });
  }
  $$('[data-filtres] [aria-pressed="true"]').forEach(b => b.setAttribute('data-bouton-ok', ''));
  function brancherFiltres(cle, rendre) {
    $$(`[data-filtres="${cle}"] button`).forEach(b => b.addEventListener('click', () => { presser(cle, b.dataset.filtre); rendre(); }));
  }
  $$('[data-basculer-tableau]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.basculerTableau, t = $(`[data-tableau="${k}"]`), g = $(`[data-graphe="${k}"]`), versTableau = t.hidden;
    t.hidden = !versTableau; g.hidden = versTableau; b.setAttribute('aria-pressed', String(versTableau)); b.textContent = versTableau ? 'Voir en graphique' : 'Voir en tableau';
  }));
  function erreurForm(form, msg) { const p = $('.erreur-etape', form); if (p) { p.textContent = msg; p.hidden = !msg; } }

  /* ---------- Calculs ---------- */
  const vendues = () => E.ventes.filter(M.vendue);
  const temps = v => new Date(v.date).getTime();
  const periode = jours => { const de = debutJour(jours - 1); return vendues().filter(v => temps(v) >= de); };
  const somme = l => l.reduce((s, v) => s + v.total, 0);
  function parJour(jours) {
    const res = []; for (let k = jours - 1; k >= 0; k--) res.push({ t: debutJour(k), v: 0, n: 0 });
    const idx = new Map(res.map((r, i) => [dateIso(r.t), i]));
    vendues().forEach(v => { const i = idx.get(dateIso(v.date)); if (i !== undefined) { res[i].v += v.total; res[i].n++; } });
    return res;
  }
  function parProduit(ventes) {
    const m = new Map();
    ventes.forEach(v => v.lignes.forEach(l => { if (!l.id) return; const x = m.get(l.id) || { id: l.id, nom: l.nom, unite: l.unite, ca: 0, qte: 0, n: 0 }; x.ca += (l.prix || 0) * l.qte; x.qte += l.qte; x.n++; m.set(l.id, x); }));
    return [...m.values()].sort((a, b) => b.ca - a.ca);
  }
  const lienProduit = id => { const p = prodParId().get(id); return p ? (p.base ? `${RACINE}produits/${p.id}.html` : `${RACINE}produits/produit.html?id=${encodeURIComponent(p.id)}`) : `${RACINE}colis.html`; };

  /* ---------- Graphiques (une seule série, une couleur, bulle au survol, vue tableau) ---------- */
  function echelle(max) {
    const brut = max / 4 || 1, p = 10 ** Math.floor(Math.log10(brut)), m = brut / p;
    const pas = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    return { pas, haut: Math.max(pas, Math.ceil(max / pas) * pas) };
  }
  function colonnes(el, donnees, { format = eurRond, chaque = 1, bulle = d => `${d.l} : ${format(d.v)}` } = {}) {
    if (!el) return;
    const max = Math.max(...donnees.map(d => d.v), 0), { pas, haut } = echelle(max || 1);
    const grilles = []; for (let x = 0; x <= haut + 1e-9; x += pas) grilles.push(x);
    const dernier = donnees.length - 1;
    el.innerHTML = `<div class="g-col-graphe" style="--n:${donnees.length}">
      <div class="g-col-graphe__axe" aria-hidden="true">${grilles.map(x => `<span style="bottom:${x / haut * 100}%"><i>${format(x)}</i></span>`).join('')}</div>
      <div class="g-col-graphe__barres">${donnees.map((d, i) => `<div class="g-col" data-bulle="${esc(bulle(d))}"><span style="height:${Math.max(d.v ? 1.5 : 0, d.v / haut * 100)}%">${i === dernier && d.v ? `<em>${format(d.v)}</em>` : ''}</span></div>`).join('')}</div>
      <div class="g-col-graphe__x" aria-hidden="true">${donnees.map((d, i) => `<span>${i % chaque === 0 || i === dernier ? esc(d.court || d.l) : ''}</span>`).join('')}</div>
      <div class="g-bulle" hidden></div>
    </div>`;
    const g = $('.g-col-graphe', el), b = $('.g-bulle', g);
    const montrer = (col, x) => { b.textContent = col.dataset.bulle; b.hidden = false; const r = g.getBoundingClientRect(), c = col.getBoundingClientRect(); b.style.left = Math.min(Math.max(c.left - r.left + c.width / 2, 70), r.width - 70) + 'px'; $$('.g-col', g).forEach(k => k.classList.toggle('actif', k === col)); };
    $$('.g-col', g).forEach(col => { col.addEventListener('pointerenter', () => montrer(col)); col.addEventListener('pointerdown', () => montrer(col)); });
    g.addEventListener('pointerleave', () => { b.hidden = true; $$('.g-col', g).forEach(k => k.classList.remove('actif')); });
  }
  function tableauDonnees(el, entetes, lignes) {
    if (!el) return;
    el.innerHTML = `<table class="g-table g-table--compacte"><thead><tr>${entetes.map((h, i) => `<th scope="col"${i ? ' class="g-num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${lignes.map(l => `<tr>${l.map((c, i) => i ? `<td class="g-num">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function barres(el, donnees, { format = eurRond, vide = 'Pas encore de ventes sur la période.' } = {}) {
    if (!el) return;
    const m = Math.max(...donnees.map(d => d.v), 1);
    el.innerHTML = donnees.length ? `<ol class="g-barres">${donnees.map(d => `<li><span class="g-barres__nom">${d.lien ? `<a href="${d.lien}">${esc(d.l)}</a>` : esc(d.l)}${d.sous ? `<small>${esc(d.sous)}</small>` : ''}</span><span class="g-barres__piste" aria-hidden="true"><span style="width:${Math.max(1.5, d.v / m * 100)}%"></span></span><b>${format(d.v)}</b></li>`).join('')}</ol>` : `<p class="g-vide">${vide}</p>`;
  }
  const kpi = (titre, valeur, sous = '') => `<div class="g-kpi"><p class="g-kpi__titre">${titre}</p><p class="g-kpi__valeur">${valeur}</p>${sous ? `<p class="g-kpi__sous">${sous}</p>` : ''}</div>`;
  const evolution = (a, b, ref) => { if (!b) return ''; const d = Math.round((a - b) / b * 100); return d === 0 ? `autant que ${ref}` : `${Math.abs(d)} % de ${d > 0 ? 'plus' : 'moins'} que ${ref}`; };
  const donneesJours = jours => parJour(jours).map((d, i, a) => ({ ...d, l: cap(jourCourt(d.t)), court: i === a.length - 1 ? 'auj.' : new Date(d.t).getDate() + (jours > 7 ? '' : ' ' + jourCourt(d.t).split(' ')[0]) }));

  /* ---------- Connexion ---------- */
  const formCx = $('#form-connexion');
  if (formCx) formCx.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(formCx), q = String(f.get('qui') || '').trim(), code = String(f.get('code') || '').trim();
    if (!q) return erreurForm(formCx, 'Indiquez votre identifiant.');
    if (code !== String(E.reglages.code || '2021')) return erreurForm(formCx, 'Code incorrect. Pour la démonstration, le code est 2021.');
    try { sessionStorage.setItem('mdc-session', q); } catch (er) { /* rien */ }
    location.href = 'index.html';
  });

  /* ---------- Tableau de bord ---------- */
  function pageTableau() {
    const auj = periode(1), maintenant = Date.now(), heureDuJour = maintenant - debutJour(0);
    const ilYa7 = vendues().filter(v => temps(v) >= debutJour(7) && temps(v) < debutJour(7) + heureDuJour);
    const aPreparer = E.ventes.filter(v => v.canal === 'retrait' && ['recue', 'preparation'].includes(v.statut));
    const pretes = E.ventes.filter(v => v.canal === 'retrait' && v.statut === 'prete');
    const v30 = periode(30), ca30 = somme(v30);
    const debutMois = new Date(); debutMois.setDate(1);
    const nouveaux = E.clients.filter(c => c.inscrit >= dateIso(debutMois)).length;
    const jourSem = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(new Date(debutJour(7)));
    $('[data-kpis="tableau"]').innerHTML = [
      kpi('Ventes aujourd’hui', eurRond(somme(auj)), `${auj.length} ticket${auj.length > 1 ? 's' : ''}${ilYa7.length ? ' · ' + evolution(somme(auj), somme(ilYa7), `${jourSem} dernier à la même heure`) : ''}`),
      kpi('Commandes à préparer', String(aPreparer.length), `${pretes.length} prête${pretes.length > 1 ? 's' : ''}, en attente du client`),
      kpi('Panier moyen, 30 jours', eur(v30.length ? ca30 / v30.length : 0), `${v30.length} ventes, ${eurRond(ca30)} au total`),
      kpi('Clients avec la carte', String(E.clients.length), `${nouveaux} inscrit${nouveaux > 1 ? 's' : ''} ce mois-ci`),
    ].join('');
    const d30 = donneesJours(30);
    colonnes($('[data-graphe="ca30"]'), d30, { chaque: 5, bulle: d => `${d.l} : ${eurRond(d.v)}, ${d.n} vente${d.n > 1 ? 's' : ''}` });
    tableauDonnees($('[data-tableau="ca30"]'), ['Jour', 'Chiffre d’affaires', 'Ventes'], d30.slice().reverse().map(d => [d.l, eurRond(d.v), d.n]));
    // Alertes
    const A = [];
    if (aPreparer.length) { const proche = aPreparer.slice().sort((a, b) => (a.retraitDebut || 0) - (b.retraitDebut || 0))[0]; A.push(['urgent', `${aPreparer.length} commande${aPreparer.length > 1 ? 's' : ''} à préparer`, `La prochaine : ${nomClient(proche)}, ${proche.jour ? proche.jour.split(' ').slice(0, 1).join('') + ' ' : ''}${proche.creneau || ''}.`, 'commandes.html', 'Préparer']); }
    if (pretes.length) A.push(['info', `${pretes.length} commande${pretes.length > 1 ? 's' : ''} prête${pretes.length > 1 ? 's' : ''}`, 'Le client peut être prévenu sur WhatsApp en un clic.', 'commandes.html', 'Voir']);
    const nd = E.demandes.filter(d => d.statut === 'nouvelle');
    if (nd.length) A.push(['info', `${nd.length} demande${nd.length > 1 ? 's' : ''} à traiter`, nd.slice(0, 2).map(d => `${d.nom} (${{ aid: 'Aïd', pro: 'pro', contact: 'message', emploi: 'candidature' }[d.type] || d.type})`).join(', ') + (nd.length > 2 ? '…' : '.'), 'demandes.html', 'Répondre']);
    const prods = produitsTous(), epuises = prods.filter(p => !p.dispo && !p.masque);
    if (epuises.length) A.push(['attention', `${epuises.length} produit${epuises.length > 1 ? 's' : ''} épuisé${epuises.length > 1 ? 's' : ''}`, epuises.slice(0, 3).map(p => p.nom).join(', ') + ' : le bouton « Ajouter » est coupé sur le site.', 'produits.html', 'Remettre en vente']);
    const demain = plusJours(1), auJ = M.auj();
    E.promos.filter(p => !p.terminee && p.debut <= auJ && p.fin >= auJ && p.fin <= demain).slice(0, 2).forEach(p => A.push(['attention', `Promo bientôt finie : ${prodParId().get(p.produit)?.nom || p.produit}`, `Elle s’arrête ${p.fin === auJ ? 'ce soir' : 'demain soir'}. Prolongez-la ou laissez-la finir.`, 'promotions.html', 'Gérer']));
    E.promos.filter(p => !p.terminee && p.debut > auJ && p.debut <= plusJours(3)).slice(0, 1).forEach(p => A.push(['info', `Promo à venir : ${prodParId().get(p.produit)?.nom || p.produit}`, `Elle commence ${dateLongue(dateDe(p.debut))}. Pensez à prévenir les clients de la carte.`, 'fidelite.html#notifier', 'Prévenir']));
    const vendus30 = new Set(parProduit(v30).map(x => x.id)), invendus = prods.filter(p => !p.masque && !vendus30.has(p.id));
    if (invendus.length) A.push(['info', `${invendus.length} produit${invendus.length > 1 ? 's' : ''} sans vente en 30 jours`, invendus.slice(0, 3).map(p => p.nom).join(', ') + (invendus.length > 3 ? '…' : '.'), 'statistiques.html', 'Voir']);
    $('[data-alertes]').innerHTML = A.length ? A.map(([niv, t, d, lien, act]) => `<li class="g-alerte g-alerte--${niv}"><span class="g-alerte__signe" aria-hidden="true"></span><div><b>${esc(t)}</b><span>${esc(d)}</span></div><a class="g-lien" href="${lien}">${act}</a></li>`).join('') : '<li class="g-vide">Rien d’urgent. Tout est à jour.</li>';
    barres($('[data-barres="top7"]'), parProduit(periode(7)).slice(0, 6).map(x => ({ l: x.nom, v: x.ca, sous: qteVendue(x.qte, x.unite), lien: lienProduit(x.id) })));
    const derniers = E.ventes.filter(v => v.statut !== 'annulee' && temps(v) <= Date.now()).slice(-6).reverse();
    $('[data-flux]').innerHTML = derniers.map(v => `<li><b>${eur(v.total)}</b><span>${v.canal === 'retrait' ? `Commande en ligne, ${{ recue: 'reçue', preparation: 'en préparation', prete: 'prête', retiree: 'retirée' }[v.statut] || ''}` : 'Passage en caisse'} · ${esc(nomClient(v))}${v.client ? ' (carte)' : ''}</span><small>${quand(v.date)}</small></li>`).join('');
    const parClient = new Map(); v30.forEach(v => { if (v.client) parClient.set(v.client, (parClient.get(v.client) || 0) + v.total); });
    barres($('[data-barres="clients30"]'), [...parClient.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, v]) => ({ l: M.client(E, id)?.nom || id, v, sous: `${v30.filter(x => x.client === id).length} passages` })));
  }

  /* ---------- Commandes ---------- */
  const LIB_STATUT = { recue: 'Reçue', preparation: 'En préparation', prete: 'Prête', retiree: 'Retirée', annulee: 'Annulée' };
  function pageCommandes() {
    const f = filtre('commandes') || 'afaire';
    const toutes = E.ventes.filter(v => v.canal === 'retrait');
    const G = { afaire: v => ['recue', 'preparation'].includes(v.statut), prete: v => v.statut === 'prete', retiree: v => v.statut === 'retiree', annulee: v => v.statut === 'annulee', toutes: () => true };
    Object.keys(G).forEach(k => { const b = $(`[data-filtres="commandes"] [data-n="${k}"]`); if (b) b.textContent = toutes.filter(G[k]).length; });
    let liste = toutes.filter(G[f]);
    liste = ['afaire', 'prete'].includes(f) ? liste.sort((a, b) => (a.retraitDebut || temps(a)) - (b.retraitDebut || temps(b))) : liste.sort((a, b) => temps(b) - temps(a)).slice(0, 30);
    const actions = v => ({
      recue: `<button type="button" class="btn btn--petit" data-cmd="preparation" data-id="${v.id}">Commencer la préparation</button><button type="button" class="retour" data-cmd="annulee" data-id="${v.id}">Annuler</button>`,
      preparation: `<button type="button" class="btn btn--petit" data-cmd="prete" data-id="${v.id}">Marquer prête</button><button type="button" class="retour" data-cmd="annulee" data-id="${v.id}">Annuler</button>`,
      prete: `<a class="btn btn--petit g-btn-wa" href="https://wa.me/${telWa(v.telLibre)}?text=${encodeURIComponent(`Bonjour ${nomClient(v).split(' ')[0]}, votre commande au marché du coin est prête${v.creneau ? ` pour votre créneau de ${v.creneau}` : ''}. Total estimé : ${eur(v.total)}, à régler au retrait. À tout à l’heure !`)}" target="_blank" rel="noopener">Prévenir sur WhatsApp</a><button type="button" class="btn btn--petit btn--encre" data-cmd="retiree" data-id="${v.id}">Retirée et payée</button>`,
      retiree: '', annulee: `<button type="button" class="retour" data-cmd="recue" data-id="${v.id}">Rétablir</button>`,
    }[v.statut] || '');
    $('[data-liste-commandes]').innerHTML = liste.length ? liste.map(v => {
      const tel = v.telLibre || M.client(E, v.client)?.tel || '';
      return `<article class="g-cmd g-cmd--${v.statut}">
        <div class="g-cmd__tete"><span class="g-statut g-statut--${v.statut}">${LIB_STATUT[v.statut] || ''}</span><b>${esc(cap(v.jour || dateLongue(temps(v))))}${v.creneau ? ', ' + esc(v.creneau) : ''}</b><span class="g-gris">n° ${esc(v.id)}</span></div>
        <h3>${esc(nomClient(v))}${v.client ? ' <span class="g-carte-mini">Carte</span>' : ''}</h3>
        <p class="g-gris">${tel ? esc(tel) + ' · ' : ''}reçue ${quand(v.date)}${v.duSite ? ' · depuis le site' : v.telephone ? ' · par téléphone' : ''}</p>
        <ul class="g-cmd__lignes">${v.lignes.map(l => `<li>${l.libre ? esc(l.nom) : `<b>${qteTxt(l.qte, l.unite)}${l.unite === 'kg' ? '' : ' ×'}</b> ${esc(l.nom)}`}${l.note ? ` <em>(${esc(l.note)})</em>` : ''}</li>`).join('')}</ul>
        ${v.note ? `<p class="g-note-client">« ${esc(v.note)} »</p>` : ''}
        <div class="g-cmd__pied"><b>${v.total ? eur(v.total) + ' estimés' : 'À peser au retrait'}</b><div class="g-cmd__actions">${actions(v)}</div></div>
      </article>`;
    }).join('') : `<p class="g-vide g-vide--grand">${{ afaire: 'Aucune commande à préparer pour l’instant. Les commandes du site arrivent ici.', prete: 'Aucune commande prête en attente.', retiree: 'Aucune commande retirée.', annulee: 'Aucune commande annulée.', toutes: 'Aucune commande.' }[f]}</p>`;
  }
  function brancherCommandes() {
    brancherFiltres('commandes', pageCommandes);
    $('[data-liste-commandes]').addEventListener('click', e => {
      const b = e.target.closest('[data-cmd]'); if (!b) return;
      const v = E.ventes.find(x => x.id === b.dataset.id); if (!v) return;
      v.statut = b.dataset.cmd; v.manuel = true;
      sauver({ preparation: 'Préparation commencée.', prete: 'Commande prête : prévenez le client sur WhatsApp.', retiree: 'Commande retirée et payée : elle compte dans les ventes du jour.', annulee: 'Commande annulée.', recue: 'Commande rétablie.' }[v.statut]);
      pageCommandes();
    });
    const sj = $('#tel-jour');
    for (let i = 0; i < 7; i++) { const t = Date.now() + i * M.JOUR, o = document.createElement('option'); o.value = M.fmtJour(t); o.textContent = (i === 0 ? 'Aujourd’hui, ' : i === 1 ? 'Demain, ' : '') + M.fmtJour(t); sj.appendChild(o); }
    const form = $('#form-tel');
    if (location.hash === '#tel') $('#fen-tel').showModal();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form), nom = String(f.get('nom') || '').trim(), lignes = String(f.get('lignes') || '').split('\n').map(x => x.trim()).filter(Boolean);
      if (!nom) return erreurForm(form, 'Indiquez le nom du client.');
      if (!lignes.length) return erreurForm(form, 'Écrivez au moins un produit.');
      erreurForm(form, '');
      const tel = String(f.get('tel') || '').trim(), telN = tel.replace(/\D/g, ''), c = telN ? E.clients.find(x => x.telComplet === telN) : null;
      E.ventes.push({ id: 'T' + String(Date.now()).slice(-6), date: new Date().toISOString(), canal: 'retrait', client: c ? c.id : null, nomLibre: c ? undefined : nom, telLibre: tel, lignes: lignes.map(x => ({ id: null, nom: x, prix: 0, qte: 1, libre: true })), total: +f.get('total') || 0, jour: f.get('jour'), creneau: f.get('creneau'), statut: 'recue', telephone: true, manuel: true });
      sauver('Commande enregistrée : elle est dans « À préparer ».');
      form.reset(); $('#fen-tel').close();
      presser('commandes', 'afaire'); pageCommandes();
    });
  }

  /* ---------- Produits ---------- */
  function modifierProduit(id, champs) {
    const a = (E.ajoutes || []).find(p => p.id === id);
    if (a) Object.assign(a, champs); else E.surcharges[id] = { ...(E.surcharges[id] || {}), ...champs };
  }
  function pageProduits() {
    const q = norm($('[data-recherche-g]').value), r = $('[data-filtre-rayon]').value, et = $('[data-filtre-etat]').value;
    const ventes = new Map(parProduit(periode(30)).map(x => [x.id, x]));
    const liste = produitsTous().filter(p => (!q || norm(p.nom + ' ' + (p.marque || '')).includes(q)) && (!r || p.rayon === r) && (!et || (et === 'ligne' && !p.masque && p.dispo) || (et === 'epuise' && !p.dispo) || (et === 'masque' && p.masque) || (et === 'promo' && p.promo) || (et === 'nouveau' && p.tampon === 'nouveau') || (et === 'ajoute' && !p.base)))
      .sort((a, b) => (a.base === b.base ? 0 : a.base ? 1 : -1));
    $('[data-compte-g]').textContent = `${liste.length} produit${liste.length > 1 ? 's' : ''}`;
    $('[data-liste-produits]').innerHTML = liste.map(p => {
      const v = ventes.get(p.id);
      return `<tr>
        <td><div class="g-prod"><img src="${M.image(p, RACINE)}" alt="" width="48" height="48" loading="lazy"><div><b>${esc(p.nom)}</b><small>${p.marque ? esc(p.marque) + ' · ' : ''}${esc(M.libelle(p))}${p.base ? '' : ' · ajouté par le magasin'}</small></div></div></td>
        <td>${esc(RAY[p.rayon]?.court || '')}</td>
        <td class="g-num">${p.promo ? `<s>${eur(p.prix)}</s> <b class="g-rouge">${eur(p.prixAffiche)}</b>` : `<b>${eur(p.prix)}</b>`}</td>
        <td class="g-num">${v ? qteTxt(v.qte, v.unite) : '0'}</td>
        <td><label class="g-interrupteur"><input type="checkbox" data-dispo="${esc(p.id)}"${p.dispo ? ' checked' : ''}><span>${p.dispo ? 'Disponible' : 'Épuisé'}</span><b class="visuellement-cache"> : ${esc(p.nom)}</b></label></td>
        <td>${p.masque ? '<span class="g-etat g-etat--masque">Masqué</span>' : p.tampon === 'promo' ? '<span class="g-etat g-etat--promo">Promo</span>' : p.tampon === 'nouveau' ? '<span class="g-etat g-etat--nouveau">Nouveau</span>' : '<span class="g-etat">En ligne</span>'}</td>
        <td class="g-actions-cell"><button type="button" class="g-petit-btn" data-modifier="${esc(p.id)}">Modifier<span class="visuellement-cache"> ${esc(p.nom)}</span></button><a class="g-lien" href="${lienProduit(p.id)}">Voir<span class="visuellement-cache"> ${esc(p.nom)} sur le site</span></a></td>
      </tr>`;
    }).join('') || '<tr><td colspan="7" class="g-vide">Aucun produit ne correspond.</td></tr>';
  }
  let photoEnCours; // undefined : inchangée ; null : retirée ; chaîne : nouvelle photo
  function apercuPhoto(src) {
    const z = $('[data-apercu-photo]');
    z.innerHTML = src ? `<img src="${src}" alt="Aperçu de la photo du produit" width="160" height="160">` : '<span>Pas encore de photo</span>';
    $('[data-retirer-photo]').hidden = !/^data:/.test(src || ''); // seulement une photo ajoutée par le magasin
  }
  function ouvrirProduit(id) {
    const form = $('#form-produit'), p = id ? produitsTous().find(x => x.id === id) : null;
    form.reset(); erreurForm(form, ''); photoEnCours = undefined;
    form.id.value = p ? p.id : '';
    $('[data-titre-produit]').textContent = p ? `Modifier : ${p.nom}` : 'Ajouter un produit';
    if (p) { ['nom', 'prix', 'unite', 'libelle', 'desc', 'usage'].forEach(k => { form[k].value = p[k] ?? ''; }); form.rayon.value = p.rayon; form.dispo.checked = p.dispo; form.masque.checked = p.masque; form.nouveau.checked = p.badge === 'nouveau'; }
    else { form.nouveau.checked = true; form.rayon.value = $('[data-filtre-rayon]').value || 'boeuf-veau'; }
    form.rayon.disabled = !!(p && p.base);
    apercuPhoto(p ? (p.photo || (p.base ? M.image(p, RACINE) : '')) : '');
    const sup = $('[data-supprimer-produit]'); sup.hidden = !(p && !p.base); sup.textContent = 'Supprimer ce produit'; delete sup.dataset.confirmer;
    const promo = p && p.promo ? `<p class="g-rappel">Promo en cours : ${eur(p.promo.prixPromo)} jusqu’au ${dateLongue(dateDe(p.promo.fin))}. Le prix ci-dessus est le prix habituel.</p>` : '';
    $('#form-produit .g-rappel')?.remove(); if (promo) form.prix.closest('.ligne-champs').insertAdjacentHTML('afterend', promo);
    $('#fen-produit').showModal();
  }
  function reduirePhoto(fichier) {
    return new Promise((ok, ko) => {
      const lecteur = new FileReader();
      lecteur.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), T = 640; c.width = c.height = T; const s = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, T, T); ok(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = ko; im.src = lecteur.result; };
      lecteur.onerror = ko; lecteur.readAsDataURL(fichier);
    });
  }
  function brancherProduits() {
    ['[data-recherche-g]', '[data-filtre-rayon]', '[data-filtre-etat]'].forEach(s => $(s).addEventListener('input', pageProduits));
    $('[data-ouvrir-produit]').addEventListener('click', () => ouvrirProduit(null));
    $('[data-liste-produits]').addEventListener('click', e => { const b = e.target.closest('[data-modifier]'); if (b) ouvrirProduit(b.dataset.modifier); });
    $('[data-liste-produits]').addEventListener('change', e => {
      const c = e.target.closest('[data-dispo]'); if (!c) return;
      modifierProduit(c.dataset.dispo, { dispo: c.checked });
      const p = produitsTous().find(x => x.id === c.dataset.dispo);
      sauver(c.checked ? `${p.nom} : de nouveau en vente sur le site.` : `${p.nom} : marqué épuisé, le bouton « Ajouter » est coupé sur le site.`);
      pageProduits();
    });
    $('[data-photo]').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { photoEnCours = await reduirePhoto(f); apercuPhoto(photoEnCours); } catch (er) { toast('Cette image ne peut pas être lue. Essayez une photo JPEG ou PNG.', true); }
    });
    $('[data-retirer-photo]').addEventListener('click', () => { photoEnCours = null; const id = $('#form-produit').id.value, p = id && produitsTous().find(x => x.id === id); apercuPhoto(p && p.base ? `${RACINE}${p.img}` : ''); if (!(p && p.base)) $('[data-retirer-photo]').hidden = true; });
    const form = $('#form-produit');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form), nom = String(f.get('nom') || '').trim(), prix = Math.round(+f.get('prix') * 100) / 100;
      if (!nom) return erreurForm(form, 'Donnez un nom au produit.');
      if (!(prix > 0)) return erreurForm(form, 'Indiquez un prix supérieur à 0 €.');
      const champs = { nom, prix, unite: f.get('unite'), libelle: String(f.get('libelle') || '').trim(), desc: String(f.get('desc') || '').trim(), usage: String(f.get('usage') || '').trim(), dispo: form.dispo.checked, masque: form.masque.checked, badge: form.nouveau.checked ? 'nouveau' : null };
      if (photoEnCours !== undefined) champs.photo = photoEnCours || undefined;
      const id = form.id.value;
      if (id) { modifierProduit(id, champs); if (photoEnCours === null) { const a = E.ajoutes.find(p => p.id === id); if (a) delete a.photo; else if (E.surcharges[id]) delete E.surcharges[id].photo; } }
      else {
        const nid = norm(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' + Date.now().toString(36).slice(-4);
        E.ajoutes.push({ id: nid, rayon: f.get('rayon'), cree: M.auj(), ...champs });
      }
      if (!sauver(id ? `${nom} : modifié, c’est à jour sur le site.` : `${nom} : ajouté au rayon ${RAY[f.get('rayon')]?.court || ''}, visible sur le site.`)) { if (!id) E.ajoutes.pop(); return; }
      $('#fen-produit').close(); pageProduits();
    });
    const sup = $('[data-supprimer-produit]');
    sup.addEventListener('click', () => {
      if (!sup.dataset.confirmer) { sup.dataset.confirmer = '1'; sup.textContent = 'Confirmer la suppression'; return; }
      const id = form.id.value; E.ajoutes = E.ajoutes.filter(p => p.id !== id); E.promos = E.promos.filter(p => p.produit !== id);
      sauver('Produit supprimé du site.'); $('#fen-produit').close(); pageProduits();
    });
    if (location.hash === '#nouveau') ouvrirProduit(null);
  }

  /* ---------- Promotions ---------- */
  const etatPromo = p => { const j = M.auj(); return p.terminee || p.fin < j ? 'terminees' : p.debut > j ? 'avenir' : 'encours'; };
  function vendusPendant(p) {
    const de = dateDe(p.debut), a = dateDe(p.fin) + M.JOUR;
    return vendues().reduce((s, v) => { const t = temps(v); return t >= de && t < a ? s + v.lignes.filter(l => l.id === p.produit).reduce((x, l) => x + l.qte, 0) : s; }, 0);
  }
  function pagePromos() {
    const f = filtre('promos') || 'encours', P = prodParId();
    ['encours', 'avenir', 'terminees'].forEach(k => { const b = $(`[data-filtres="promos"] [data-n="${k}"]`); if (b) b.textContent = E.promos.filter(p => etatPromo(p) === k).length; });
    const liste = E.promos.filter(p => etatPromo(p) === f).sort((a, b) => f === 'terminees' ? (b.fin > a.fin ? 1 : -1) : (a.fin > b.fin ? 1 : -1));
    $('[data-liste-promos]').innerHTML = liste.length ? liste.map(pr => {
      const p = P.get(pr.produit); if (!p) return '';
      const avant = f === 'terminees' ? (pr.prixAvant || p.prix) : p.prix, remise = Math.round((1 - pr.prixPromo / avant) * 100);
      const restant = Math.round((dateDe(pr.fin) - debutJour(0)) / M.JOUR);
      const quandTxt = f === 'encours' ? `Jusqu’au ${dateLongue(dateDe(pr.fin))} · ${restant === 0 ? 'dernier jour' : `encore ${restant + 1} jours`}` : f === 'avenir' ? `Du ${dateLongue(dateDe(pr.debut))} au ${dateLongue(dateDe(pr.fin))}` : `Terminée le ${dateLongue(pr.terminee ? dateDe(pr.finReelle || pr.fin) : dateDe(pr.fin))}`;
      const qv = f === 'avenir' ? 0 : vendusPendant(pr);
      const act = f === 'encours' ? `<button type="button" class="g-petit-btn" data-promo-modifier="${pr.id}">Modifier</button><button type="button" class="btn btn--petit btn--encre" data-promo-terminer="${pr.id}">Terminer maintenant</button>`
        : f === 'avenir' ? `<button type="button" class="g-petit-btn" data-promo-modifier="${pr.id}">Modifier</button><button type="button" class="retour" data-promo-annuler="${pr.id}">Annuler</button>`
          : `<button type="button" class="btn btn--petit" data-promo-relancer="${pr.id}">Relancer</button>`;
      return `<article class="g-promo g-promo--${f}">
        <img src="${M.image(p, RACINE)}" alt="" width="88" height="88" loading="lazy">
        <div class="g-promo__corps"><h3>${esc(p.nom)}</h3>
          <p class="g-promo__prix"><s>${eur(avant)}</s> <b>${eur(pr.prixPromo)}</b> <span>${esc(M.libelle(p))}</span> <em class="g-remise">moins ${remise} %</em></p>
          <p class="g-gris">${quandTxt}${pr.texte ? ` · « ${esc(pr.texte)} »` : ''}</p>
          ${f !== 'avenir' ? `<p class="g-promo__vendus"><b>${qteVendue(qv, p.unite)}</b> ${f === 'encours' ? 'depuis le début de la promo' : 'pendant la promo'}</p>` : ''}
        </div>
        <div class="g-promo__actions">${act}</div>
      </article>`;
    }).join('') : `<p class="g-vide g-vide--grand">${{ encours: 'Aucune promotion en cours. Lancez-en une : le tampon « Promo » apparaît aussitôt sur le site.', avenir: 'Aucune promotion programmée.', terminees: 'Aucune promotion terminée.' }[f]}</p>`;
  }
  function remplirSelectProduits(sel, valeur) {
    const P = produitsTous().filter(p => !p.masque);
    sel.innerHTML = M.CAT.rayons.map(r => `<optgroup label="${esc(r.nom)}">${P.filter(p => p.rayon === r.slug).map(p => `<option value="${esc(p.id)}">${esc(p.nom)} · ${eur(p.prix)} ${esc(M.libelle(p))}</option>`).join('')}</optgroup>`).join('');
    if (valeur) sel.value = valeur;
  }
  function ouvrirPromo(pr, relance = false) {
    const form = $('#form-promo'); form.reset(); erreurForm(form, '');
    remplirSelectProduits(form.produit, pr?.produit);
    form.id.value = pr && !relance ? pr.id : '';
    $('[data-titre-promo]').textContent = pr && !relance ? 'Modifier la promotion' : 'Nouvelle promotion';
    form.debut.value = pr && !relance ? pr.debut : M.auj(); form.fin.value = pr && !relance ? pr.fin : plusJours(6);
    form.prixPromo.value = pr ? pr.prixPromo : ''; form.texte.value = pr ? (pr.texte || '') : '';
    form.notifier.checked = !(pr && !relance);
    majRappelPromo(); $('#fen-promo').showModal();
  }
  function majRappelPromo() {
    const form = $('#form-promo'), p = produitsTous().find(x => x.id === form.produit.value);
    $('[data-prix-habituel]').textContent = p ? `Prix habituel : ${eur(p.prix)} ${M.libelle(p)}` : '';
    if (p && form.prixPromo.value) form.querySelector('[data-remise]').value = Math.round((1 - form.prixPromo.value / p.prix) * 100) || '';
  }
  function brancherPromos() {
    brancherFiltres('promos', pagePromos);
    $('[data-ouvrir-promo]').addEventListener('click', () => ouvrirPromo(null));
    const form = $('#form-promo');
    form.produit.addEventListener('change', () => { form.prixPromo.value = ''; form.querySelector('[data-remise]').value = ''; majRappelPromo(); });
    form.prixPromo.addEventListener('input', majRappelPromo);
    form.querySelector('[data-remise]').addEventListener('input', e => { const p = produitsTous().find(x => x.id === form.produit.value), r = +e.target.value; if (p && r > 0 && r < 90) form.prixPromo.value = M.arrondi(p.prix * (1 - r / 100), 0.1).toFixed(2); });
    $('[data-liste-promos]').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.dataset.promoModifier || b.dataset.promoTerminer || b.dataset.promoAnnuler || b.dataset.promoRelancer, pr = E.promos.find(x => x.id === id); if (!pr) return;
      if (b.dataset.promoModifier) ouvrirPromo(pr);
      else if (b.dataset.promoRelancer) ouvrirPromo(pr, true);
      else if (b.dataset.promoTerminer) { pr.terminee = true; pr.finReelle = M.auj(); sauver('Promotion terminée : le prix habituel est revenu sur le site.'); pagePromos(); }
      else if (b.dataset.promoAnnuler) { E.promos = E.promos.filter(x => x !== pr); sauver('Promotion programmée annulée.'); pagePromos(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form), p = produitsTous().find(x => x.id === f.get('produit')), prixPromo = Math.round(+f.get('prixPromo') * 100) / 100, debut = f.get('debut'), fin = f.get('fin'), id = form.id.value;
      if (!p) return erreurForm(form, 'Choisissez un produit.');
      if (!(prixPromo > 0) || prixPromo >= p.prix) return erreurForm(form, `Le prix promo doit être inférieur au prix habituel (${eur(p.prix)}).`);
      if (!debut || !fin || fin < debut) return erreurForm(form, 'La date de fin doit être après la date de début.');
      const conflit = E.promos.find(x => x.id !== id && x.produit === p.id && !x.terminee && x.debut <= fin && x.fin >= debut);
      if (conflit) return erreurForm(form, `Une promotion existe déjà sur ce produit du ${dateLongue(dateDe(conflit.debut))} au ${dateLongue(dateDe(conflit.fin))}.`);
      const pr = { id: id || 'P' + Date.now().toString(36), produit: p.id, prixPromo, prixAvant: p.prix, debut, fin, texte: String(f.get('texte') || '').trim() };
      if (id) Object.assign(E.promos.find(x => x.id === id), pr); else E.promos.push(pr);
      let msg = debut <= M.auj() ? `Promotion lancée : ${p.nom} à ${eur(prixPromo)}, le tampon est sur le site.` : `Promotion programmée : elle s’affichera ${dateLongue(dateDe(debut))}.`;
      if (form.notifier.checked) { const n = E.clients.filter(c => c.notif).length; E.notifs.unshift({ id: 'N' + Date.now().toString(36), date: new Date().toISOString(), cible: 'tous', texte: `${pr.texte ? pr.texte + ' : ' : ''}${p.nom} à ${eur(prixPromo)} ${M.libelle(p)} au lieu de ${eur(p.prix)}, jusqu’au ${dateLongue(dateDe(fin))}.`, envoyes: n }); msg += ` ${n} clients prévenus.`; }
      sauver(msg); $('#fen-promo').close();
      presser('promos', etatPromo(pr)); pagePromos();
    });
    if (location.hash === '#nouvelle') ouvrirPromo(null);
  }

  /* ---------- Packs ---------- */
  function modifierPack(id, champs) { const a = E.packs.find(c => c.id === id); if (a) Object.assign(a, champs); else E.packsSurcharges[id] = { ...(E.packsSurcharges[id] || {}), ...champs }; }
  const vendus30Pack = id => periode(30).reduce((s, v) => s + v.lignes.filter(l => l.id === id).length, 0);
  function pagePacks() {
    $('[data-liste-packs]').innerHTML = M.packs(E).map(c => {
      const valeur = (c.lignes || []).reduce((s, l) => s + (l.prix || 0) * (l.qte || 0), 0), n = vendus30Pack(c.id);
      return `<article class="g-pack${c.actif ? '' : ' g-pack--masque'}">
        <div class="g-pack__photo"><img src="${M.imagePack(c, RACINE)}" alt="${esc(c.nom)}" width="400" height="400" loading="lazy">${c.actif ? '' : '<span class="g-etat g-etat--masque">Masqué du site</span>'}</div>
        <div class="g-pack__corps">
          <h3>${esc(c.nom)} <span>${esc(c.poids || '')}</span></h3>
          <p class="g-pack__prix"><b>${eur(c.prix)}</b>${valeur > c.prix ? ` <span>au lieu de ${eur(valeur)} au détail</span>` : ''}</p>
          ${c.pour ? `<p>${esc(c.pour)}</p>` : ''}
          <ul>${(c.contenu || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="g-gris">${n} vendu${n > 1 ? 's' : ''} en 30 jours${c.base ? '' : ' · créé par le magasin'}</p>
          <div class="g-pack__actions"><button type="button" class="g-petit-btn" data-pack-modifier="${c.id}">Modifier</button><button type="button" class="retour" data-pack-basculer="${c.id}">${c.actif ? 'Retirer du site' : 'Remettre en ligne'}</button>${c.base ? '' : `<button type="button" class="g-danger" data-pack-supprimer="${c.id}">Supprimer</button>`}</div>
        </div>
      </article>`;
    }).join('');
  }
  let compo = [];
  function rendreCompo() {
    $('[data-compo]').innerHTML = compo.length ? `<ul class="g-compo__liste">${compo.map((l, i) => `<li><span>${esc(l.texte)}</span>${l.prix ? `<small>${eur(l.prix * l.qte)}</small>` : ''}<button type="button" class="g-petit-btn" data-compo-retirer="${i}" aria-label="Retirer ${esc(l.texte)}">Retirer</button></li>`).join('')}</ul>` : '<p class="g-vide">Ajoutez les produits du pack ci-dessous.</p>';
    const valeur = compo.reduce((s, l) => s + (l.prix || 0) * (l.qte || 0), 0), prix = +$('#form-pack').prix.value;
    $('[data-compo-valeur]').textContent = valeur ? `Valeur au détail des produits ajoutés : ${eur(valeur)}${prix ? (prix < valeur ? `, soit ${eur(valeur - prix)} d’économie pour le client.` : '.') : '.'}` : '';
  }
  function ouvrirPack(c) {
    const form = $('#form-pack'); form.reset(); erreurForm(form, '');
    form.id.value = c ? c.id : ''; $('[data-titre-pack]').textContent = c ? `Modifier : ${c.nom}` : 'Créer un pack';
    const P = produitsTous().filter(p => !p.masque && p.base);
    form.img.innerHTML = P.map(p => `<option value="${esc(p.id)}">${esc(p.nom)}</option>`).join('');
    remplirSelectProduits($('[data-compo-produit]'));
    if (c) { ['nom', 'poids', 'prix', 'pour'].forEach(k => { form[k].value = c[k] ?? ''; }); form.img.value = c.img; form.actif.checked = c.actif; compo = c.lignes ? c.lignes.map(l => ({ ...l })) : (c.contenu || []).map(t => ({ texte: t })); }
    else { compo = []; form.actif.checked = true; }
    rendreCompo(); $('#fen-pack').showModal();
  }
  function brancherPacks() {
    $('[data-ouvrir-pack]').addEventListener('click', () => ouvrirPack(null));
    $('[data-liste-packs]').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.dataset.packModifier || b.dataset.packBasculer || b.dataset.packSupprimer, c = M.packs(E).find(x => x.id === id); if (!c) return;
      if (b.dataset.packModifier) return ouvrirPack(c);
      if (b.dataset.packBasculer) { modifierPack(id, { actif: !c.actif }); sauver(c.actif ? `${c.nom} : retiré de la page Colis.` : `${c.nom} : de nouveau en ligne.`); return pagePacks(); }
      if (!b.dataset.confirmer) { b.dataset.confirmer = '1'; b.textContent = 'Confirmer'; return; }
      E.packs = E.packs.filter(x => x.id !== id); sauver('Pack supprimé.'); pagePacks();
    });
    $('[data-compo-ajouter]').addEventListener('click', () => {
      const p = produitsTous().find(x => x.id === $('[data-compo-produit]').value), q = +$('[data-compo-qte]').value || 1; if (!p) return;
      compo.push({ id: p.id, qte: q, prix: p.prix, texte: p.unite === 'kg' ? `${qteTxt(q, 'kg')} de ${p.nom.toLowerCase()}` : `${qteTxt(q)} × ${p.nom}` });
      if (compo.length === 1 && !$('#form-pack').id.value && p.base) $('#form-pack').img.value = p.id;
      rendreCompo();
    });
    $('[data-compo]').addEventListener('click', e => { const b = e.target.closest('[data-compo-retirer]'); if (b) { compo.splice(+b.dataset.compoRetirer, 1); rendreCompo(); } });
    const form = $('#form-pack');
    form.prix.addEventListener('input', rendreCompo);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form), nom = String(f.get('nom') || '').trim(), prix = +f.get('prix');
      if (!nom) return erreurForm(form, 'Donnez un nom au pack.');
      if (!(prix > 0)) return erreurForm(form, 'Indiquez le prix du pack.');
      if (!compo.length) return erreurForm(form, 'Ajoutez au moins un produit au pack.');
      const champs = { nom, poids: String(f.get('poids') || '').trim(), prix, pour: String(f.get('pour') || '').trim(), img: f.get('img'), actif: form.actif.checked, contenu: compo.map(l => l.texte), lignes: compo };
      const id = form.id.value;
      if (id) modifierPack(id, champs); else E.packs.push({ id: 'pack-' + Date.now().toString(36), ...champs });
      sauver(id ? `${nom} : modifié.` : `${nom} : créé${champs.actif ? ', il est sur la page Colis' : ''}.`); $('#fen-pack').close(); pagePacks();
    });
    if (location.hash === '#nouveau-pack') ouvrirPack(null);
  }

  /* ---------- Fidélité ---------- */
  const INACTIF = 21;
  function statsClients() { return E.clients.map(c => ({ c, s: M.statsClient(E, c.id) })); }
  function cibles(cible) {
    const L = statsClients().filter(x => x.c.notif);
    if (cible === 'inactifs') return L.filter(x => !x.s.dernier || joursEntre(x.s.dernier) >= INACTIF);
    if (cible === 'meilleurs') return L.sort((a, b) => b.s.total - a.s.total).slice(0, 10);
    if (cible === 'proches') return L.filter(x => x.c.proximite);
    return L;
  }
  function pageFidelite() {
    const S = statsClients(), v30 = periode(30), ca30 = somme(v30), avec = v30.filter(v => v.client), sans = v30.filter(v => !v.client);
    const debutMois = dateIso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), nouveaux = E.clients.filter(c => c.inscrit >= debutMois).length;
    const cagn = S.reduce((s, x) => s + x.s.cagnotte, 0), nCagn = S.filter(x => x.s.cagnotte >= 5).length, offert = S.reduce((s, x) => s + x.s.offert, 0);
    $('[data-kpis="fidelite"]').innerHTML = [
      kpi('Clients avec la carte', String(E.clients.length), `${nouveaux} inscrit${nouveaux > 1 ? 's' : ''} ce mois-ci · ${E.clients.filter(c => c.notif).length} acceptent les notifications`),
      kpi('Dépensé avec la carte, 30 jours', eurRond(somme(avec)), `${pct(somme(avec), ca30)} % du chiffre d’affaires du magasin`),
      kpi('Panier moyen avec la carte', eur(avec.length ? somme(avec) / avec.length : 0), `contre ${eur(sans.length ? somme(sans) / sans.length : 0)} sans la carte`),
      kpi('Cagnottes à dépenser', eurRond(cagn), `${nCagn} client${nCagn > 1 ? 's ont' : ' a'} 5 € ou plus · ${eurRond(offert)} déjà offerts en bons`),
    ].join('');
    const q = norm($('[data-recherche-client]').value), f = $('[data-filtre-client]').value, tri = $('[data-tri-client]').value;
    let L = S.filter(x => !q || norm(x.c.nom + ' ' + x.c.carte + ' ' + (x.c.tel || '')).includes(q));
    if (f === 'meilleurs') L = L.sort((a, b) => b.s.total - a.s.total).slice(0, 10);
    if (f === 'inactifs') L = L.filter(x => !x.s.dernier || joursEntre(x.s.dernier) >= INACTIF);
    if (f === 'nouveaux') L = L.filter(x => x.c.inscrit >= debutMois);
    if (f === 'cagnotte') L = L.filter(x => x.s.cagnotte >= 5);
    L.sort((a, b) => tri === 'achats' ? b.s.achats - a.s.achats : tri === 'dernier' ? String(b.s.dernier || '').localeCompare(String(a.s.dernier || '')) : tri === 'nom' ? a.c.nom.localeCompare(b.c.nom, 'fr') : b.s.total - a.s.total);
    $('[data-liste-clients]').innerHTML = L.map(({ c, s }) => `<tr>
      <td><b>${esc(c.nom)}</b>${c.duSite ? ' <span class="g-etat g-etat--nouveau">Nouveau</span>' : ''}<small class="g-sous-cell">${esc(c.carte)} · ${c.notif ? 'notifications oui' : 'notifications non'}</small></td>
      <td class="g-num">${s.achats}</td>
      <td class="g-num"><b>${eur(s.total)}</b></td>
      <td>${s.dernier ? ilYa(s.dernier) : 'pas encore venu'}</td>
      <td class="g-favoris">${esc(s.favoris.slice(0, 2).join(', ') || '·')}</td>
      <td class="g-num">${s.cagnotte ? `<b>${eur(s.cagnotte)}</b>` : '0 €'}<small class="g-sous-cell">${s.points} points</small></td>
      <td><button type="button" class="g-petit-btn" data-client="${c.id}">Voir<span class="visuellement-cache"> ${esc(c.nom)}</span></button></td>
    </tr>`).join('') || '<tr><td colspan="7" class="g-vide">Aucun client ne correspond.</td></tr>';
    $('[data-liste-notifs]').innerHTML = E.notifs.slice().sort((a, b) => b.date > a.date ? 1 : -1).map(n => `<tr><td>${quand(n.date)}</td><td>${esc(n.texte)}</td><td>${esc({ tous: 'Tous les clients', inactifs: 'Clients pas venus depuis 3 semaines', meilleurs: '10 meilleurs clients', proches: 'Clients près du magasin' }[n.cible] || n.cible)}</td><td class="g-num">${n.envoyes}</td></tr>`).join('');
    const R = E.reglages;
    $('[data-regles]').textContent = `${R.pointsParEuro} point par euro dépensé · ${R.seuil} points = 5 € offerts${R.ramadanDouble ? ' · points doublés pendant le Ramadan' : ''}.`;
    majCible();
  }
  function detailClient(id) {
    const c = M.client(E, id), s = M.statsClient(E, id);
    $('[data-titre-client]').textContent = c.nom;
    const wa = telWa(c.telComplet);
    $('[data-detail-client]').innerHTML = `
      <p class="g-gris">Carte ${esc(c.carte)} · ${esc(c.tel || '')} · inscrit le ${dateLongue(dateDe(c.inscrit))}<br>Notifications : ${c.notif ? 'oui' : 'non'} · Près du magasin : ${c.proximite ? 'oui' : 'non'}</p>
      <div class="g-mini-kpis"><div><b>${eur(s.total)}</b><span>dépensés</span></div><div><b>${s.achats}</b><span>passages</span></div><div><b>${eur(s.achats ? s.total / s.achats : 0)}</b><span>panier moyen</span></div><div><b>${eur(s.cagnotte)}</b><span>cagnotte (${s.points} pts)</span></div></div>
      <p class="g-gris">Bons de 5 € déjà utilisés : ${eur(s.offert)}. Prochain bon dans ${(E.reglages.seuil || 100) - (s.points % (E.reglages.seuil || 100))} points.</p>
      ${s.favoris.length ? `<p><b>Achète surtout</b> : ${esc(s.favoris.join(', '))}.</p>` : ''}
      <h3 class="g-h3">Ses derniers achats</h3>
      <div class="g-table-zone"><table class="g-table g-table--compacte"><thead><tr><th scope="col">Date</th><th scope="col">Où</th><th scope="col">Ce qu’il a pris</th><th scope="col" class="g-num">Total</th></tr></thead><tbody>${s.ventes.slice(-10).reverse().map(v => `<tr><td>${quand(v.date)}</td><td>${v.canal === 'retrait' ? 'En ligne' : 'Caisse'}</td><td>${esc(v.lignes.map(l => l.nom).slice(0, 3).join(', '))}${v.lignes.length > 3 ? '…' : ''}</td><td class="g-num">${eur(v.total)}</td></tr>`).join('') || '<tr><td colspan="4" class="g-vide">Pas encore d’achat.</td></tr>'}</tbody></table></div>
      <div class="g-fen__actions">
        <button type="button" class="btn btn--petit" data-caisse="${c.id}">Ajouter un achat en caisse</button>
        ${s.cagnotte >= 5 ? `<button type="button" class="btn btn--petit btn--encre" data-utiliser="${c.id}">Utiliser 5 € de cagnotte</button>` : ''}
        ${wa ? `<a class="g-lien" href="https://wa.me/${wa}" target="_blank" rel="noopener">Écrire sur WhatsApp</a>` : ''}
        <button type="button" class="retour" data-fermer-fen>Fermer</button>
      </div>`;
    const d = $('#fen-client'); if (!d.open) d.showModal();
  }
  function majCible() {
    const form = $('#form-notif'); if (!form) return;
    const n = cibles(form.cible.value).length;
    $('[data-nb-cible]').textContent = `Sera envoyée à ${n} client${n > 1 ? 's' : ''}.`;
    const t = form.texte.value.trim(); $('[data-apercu-notif]').textContent = t || 'Votre message apparaîtra ici.'; $('[data-compteur-texte]').textContent = form.texte.value.length;
  }
  function brancherFidelite() {
    ['[data-recherche-client]', '[data-filtre-client]', '[data-tri-client]'].forEach(s => $(s).addEventListener('input', pageFidelite));
    $('[data-liste-clients]').addEventListener('click', e => { const b = e.target.closest('[data-client]'); if (b) detailClient(b.dataset.client); });
    $('[data-detail-client]').addEventListener('click', e => {
      const b = e.target.closest('[data-caisse], [data-utiliser]'); if (!b) return;
      if (b.dataset.utiliser) { const c = M.client(E, b.dataset.utiliser); c.ajustement = (c.ajustement || 0) - (E.reglages.seuil || 100); sauver(`5 € de cagnotte utilisés par ${c.nom}.`); detailClient(c.id); pageFidelite(); return; }
      const c = M.client(E, b.dataset.caisse), form = $('#form-caisse'); form.reset(); erreurForm(form, ''); form.client.value = c.id;
      $('[data-caisse-client]').textContent = `${c.nom}, carte ${c.carte}`; $('#fen-client').close(); $('#fen-caisse').showModal();
    });
    const fc = $('#form-caisse');
    fc.addEventListener('submit', e => {
      e.preventDefault();
      const montant = Math.round(+fc.montant.value * 100) / 100, id = fc.client.value;
      if (!(montant > 0)) return erreurForm(fc, 'Indiquez le montant du ticket.');
      E.ventes.push({ id: 'K' + String(Date.now()).slice(-6), date: new Date().toISOString(), canal: 'magasin', client: id, lignes: [{ id: null, nom: 'Achat en caisse', prix: montant, qte: 1, libre: true }], total: montant, manuel: true });
      sauver(`${eur(montant)} ajoutés à la carte : ${Math.floor(montant * (E.reglages.pointsParEuro || 1))} points gagnés.`);
      $('#fen-caisse').close(); pageFidelite(); detailClient(id);
    });
    const fn = $('#form-notif');
    fn.addEventListener('input', majCible);
    const MODELES = {
      promo: () => { const p = produitsTous().find(x => x.promo); return p ? `Ce week-end : ${p.nom.toLowerCase()} à ${eur(p.prixAffiche)} ${M.libelle(p)}. Montrez votre carte en caisse.` : 'Ce week-end, nos brochettes marinées à prix doux. Montrez votre carte en caisse.'; },
      arrivage: () => 'Arrivage d’agneau ce matin : gigots, côtelettes et épaules découpés à la demande. Réservez en ligne, prêt en 2 h.',
      ramadan: () => 'Ramadan approche : réservez votre viande de la semaine en ligne et passez la prendre sans faire la queue.',
    };
    $$('[data-modele]').forEach(b => b.addEventListener('click', () => { fn.texte.value = MODELES[b.dataset.modele]().slice(0, 140); majCible(); fn.texte.focus(); }));
    fn.addEventListener('submit', e => {
      e.preventDefault();
      const texte = fn.texte.value.trim(); if (!texte) return erreurForm(fn, 'Écrivez le message à envoyer.');
      erreurForm(fn, '');
      const n = cibles(fn.cible.value).length;
      E.notifs.unshift({ id: 'N' + Date.now().toString(36), date: new Date().toISOString(), cible: fn.cible.value, texte, envoyes: n });
      sauver(`Notification envoyée à ${n} clients (démonstration : rien n’est réellement envoyé).`); fn.reset(); pageFidelite();
    });
  }

  /* ---------- Statistiques ---------- */
  function pageStats() {
    const jours = +(filtre('periode') || 30), ventes = periode(jours), ca = somme(ventes), n = ventes.length;
    const enLigne = ventes.filter(v => v.canal === 'retrait'), avant = jours <= 15 ? vendues().filter(v => temps(v) >= debutJour(2 * jours - 1) && temps(v) < debutJour(jours - 1)) : [];
    $('[data-kpis="stats"]').innerHTML = [
      kpi(`Chiffre d’affaires, ${jours} jours`, eurRond(ca), avant.length ? evolution(ca, somme(avant), `les ${jours} jours d’avant`) : `${eurRond(ca / jours)} par jour en moyenne`),
      kpi('Ventes', String(n), `${(n / jours).toFixed(1).replace('.', ',')} par jour`),
      kpi('Panier moyen', eur(n ? ca / n : 0), `${eur(enLigne.length ? somme(enLigne) / enLigne.length : 0)} pour les commandes en ligne`),
      kpi('Commandes en ligne', `${pct(somme(enLigne), ca)} %`, `du chiffre d’affaires, ${enLigne.length} commandes retirées`),
    ].join('');
    const dj = donneesJours(jours);
    colonnes($('[data-graphe="ca"]'), dj, { chaque: jours > 7 ? 5 : 1, bulle: d => `${d.l} : ${eurRond(d.v)}, ${d.n} vente${d.n > 1 ? 's' : ''}` });
    tableauDonnees($('[data-tableau="ca"]'), ['Jour', 'Chiffre d’affaires', 'Ventes'], dj.slice().reverse().map(d => [d.l, eurRond(d.v), d.n]));
    const pp = parProduit(ventes), P = prodParId();
    barres($('[data-barres="top10"]'), pp.slice(0, 10).map(x => ({ l: x.nom, v: x.ca, sous: qteVendue(x.qte, x.unite), lien: lienProduit(x.id) })));
    const parRayon = new Map(); pp.forEach(x => { const r = P.get(x.id)?.rayon, nom = r ? RAY[r].court : 'Colis et packs'; parRayon.set(nom, (parRayon.get(nom) || 0) + x.ca); });
    barres($('[data-barres="rayons"]'), [...parRayon.entries()].sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v, sous: `${pct(v, ca)} %` })));
    const heures = []; for (let h = E.reglages.ouvre || 8; h < (E.reglages.ferme || 20); h++) heures.push({ l: `${h} h – ${h + 1} h`, court: `${h} h`, v: 0 });
    ventes.filter(v => v.canal === 'magasin').forEach(v => { const h = new Date(v.date).getHours() - (E.reglages.ouvre || 8); if (heures[h]) heures[h].v++; });
    colonnes($('[data-graphe="heures"]'), heures, { format: x => String(Math.round(x)), chaque: 2, bulle: d => `${d.l} : ${d.v} vente${d.v > 1 ? 's' : ''}` });
    const cren = new Map(); enLigne.forEach(v => { if (v.creneau) cren.set(v.creneau, (cren.get(v.creneau) || 0) + 1); });
    barres($('[data-barres="creneaux"]'), [...cren.entries()].sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v })), { format: x => `${x} commande${x > 1 ? 's' : ''}` });
    const vendus = new Set(pp.map(x => x.id)), inv = produitsTous().filter(p => !p.masque && !vendus.has(p.id));
    $('[data-invendus]').innerHTML = inv.length ? inv.slice(0, 12).map(p => `<li><a href="${lienProduit(p.id)}">${esc(p.nom)}</a><span>${esc(RAY[p.rayon]?.court || '')} · ${eur(p.prixAffiche)} ${esc(M.libelle(p))}</span></li>`).join('') + (inv.length > 12 ? `<li class="g-gris">et ${inv.length - 12} autres</li>` : '') : '<li class="g-vide">Tous les produits se sont vendus au moins une fois sur la période.</li>';
    const avec = somme(ventes.filter(v => v.client));
    barres($('[data-barres="carte"]'), [{ l: 'Clients avec la carte', v: avec, sous: `${pct(avec, ca)} %` }, { l: 'Clients sans carte', v: ca - avec, sous: `${pct(ca - avec, ca)} %` }]);
  }
  function brancherStats() {
    brancherFiltres('periode', pageStats);
    $('[data-export-csv]').addEventListener('click', () => {
      const jours = +(filtre('periode') || 30), L = [['Date', 'Heure', 'Canal', 'Client', 'Produit', 'Quantité', 'Unité', 'Prix unitaire (€)', 'Total ligne (€)']];
      periode(jours).forEach(v => v.lignes.forEach(l => L.push([dateIso(v.date), heure(v.date), v.canal === 'retrait' ? 'Commande en ligne' : 'Caisse', nomClient(v), l.nom, String(l.qte).replace('.', ','), l.unite || '', String(l.prix || 0).replace('.', ','), String(Math.round((l.prix || 0) * l.qte * 100) / 100).replace('.', ',')])));
      telecharger(`ventes-marche-du-coin-${M.auj()}.csv`, '﻿' + L.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
      toast(`Export prêt : ${L.length - 1} lignes de vente, à ouvrir dans Excel.`);
    });
  }

  /* ---------- Demandes ---------- */
  const TYPES = { aid: 'Réservation Aïd', pro: 'Professionnel', contact: 'Message', emploi: 'Candidature' };
  function pageDemandes() {
    const f = filtre('demandes') || 'toutes';
    ['toutes', ...Object.keys(TYPES)].forEach(k => { const b = $(`[data-filtres="demandes"] [data-n="${k}"]`); if (b) { const n = E.demandes.filter(d => (k === 'toutes' || d.type === k) && d.statut === 'nouvelle').length; b.textContent = n || ''; } });
    const L = E.demandes.filter(d => f === 'toutes' || d.type === f).sort((a, b) => (a.statut === 'nouvelle') === (b.statut === 'nouvelle') ? (b.date > a.date ? 1 : -1) : a.statut === 'nouvelle' ? -1 : 1);
    $('[data-liste-demandes]').innerHTML = L.length ? L.map(d => {
      const contact = /@/.test(d.tel) && !/…/.test(d.tel) ? `<a class="g-lien" href="mailto:${esc(d.tel)}">Répondre par e-mail</a>` : telSur(d.tel) ? `<a class="g-lien" href="tel:${esc(d.tel.replace(/\s/g, ''))}">Appeler</a>` : '';
      return `<article class="g-demande g-demande--${d.statut}">
        <div class="g-demande__tete"><span class="g-type g-type--${d.type}">${TYPES[d.type] || d.type}</span><span class="g-gris">${quand(d.date)}</span></div>
        <h3>${esc(d.nom)}</h3>
        <p>${esc(d.detail)}</p>
        <p class="g-gris">${esc(d.tel || '')}${d.duSite ? ' · envoyé depuis le site' : ''}</p>
        <div class="g-demande__pied"><label class="g-select g-select--petit">Suivi <select data-statut-demande="${d.id}"><option value="nouvelle"${d.statut === 'nouvelle' ? ' selected' : ''}>À traiter</option><option value="rappelee"${d.statut === 'rappelee' ? ' selected' : ''}>Rappelé</option><option value="traitee"${d.statut === 'traitee' ? ' selected' : ''}>Traitée</option></select></label>${contact}</div>
      </article>`;
    }).join('') : '<p class="g-vide g-vide--grand">Aucune demande de ce type pour l’instant.</p>';
  }
  function brancherDemandes() {
    brancherFiltres('demandes', pageDemandes);
    $('[data-liste-demandes]').addEventListener('change', e => { const s = e.target.closest('[data-statut-demande]'); if (!s) return; const d = E.demandes.find(x => x.id === s.dataset.statutDemande); d.statut = s.value; sauver('Suivi mis à jour.'); pageDemandes(); });
  }

  /* ---------- Réglages ---------- */
  function pageReglages() {
    const form = $('#form-reglages'), R = E.reglages;
    form.annonce.value = R.annonce || ''; form.whatsapp.value = R.whatsapp || ''; form.delai.value = R.delai; form.ouvre.value = R.ouvre; form.ferme.value = R.ferme;
    form.pointsParEuro.value = R.pointsParEuro; form.seuil.value = R.seuil; form.ramadanDouble.checked = !!R.ramadanDouble;
    majApercuAnnonce();
  }
  function majApercuAnnonce() { const t = $('#form-reglages').annonce.value.trim(), a = $('[data-apercu-annonce]'); a.hidden = !t; a.innerHTML = `<span>Aperçu</span><div class="annonce"><b>Info du magasin</b> ${esc(t)}</div>`; }
  function brancherReglages() {
    const form = $('#form-reglages');
    form.annonce.addEventListener('input', majApercuAnnonce);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ouvre = +form.ouvre.value, ferme = +form.ferme.value;
      if (!(ouvre >= 5 && ferme <= 24 && ferme > ouvre + 4)) { toast('Vérifiez les horaires : la fermeture doit être au moins 4 h après l’ouverture.', true); return; }
      Object.assign(E.reglages, { annonce: form.annonce.value.trim(), whatsapp: form.whatsapp.value.trim(), delai: Math.min(24, Math.max(1, +form.delai.value || 2)), ouvre, ferme, pointsParEuro: Math.max(1, +form.pointsParEuro.value || 1), seuil: Math.max(50, +form.seuil.value || 100), ramadanDouble: form.ramadanDouble.checked });
      sauver('Réglages enregistrés : le site est à jour.');
      $('[data-etat-reglages]').textContent = `Enregistré à ${heure(Date.now())}.`;
    });
    $('[data-export-json]').addEventListener('click', () => { telecharger(`sauvegarde-marche-du-coin-${M.auj()}.json`, JSON.stringify(E, null, 1), 'application/json'); toast('Sauvegarde téléchargée.'); });
    const conf = $('[data-confirmer-reinit]');
    $('[data-reinitialiser]').addEventListener('click', () => { conf.hidden = false; $('[data-reinit-oui]').focus(); });
    $('[data-reinit-non]').addEventListener('click', () => { conf.hidden = true; });
    $('[data-reinit-oui]').addEventListener('click', () => { E = M.reinitialiser(); conf.hidden = true; pageReglages(); majNav(); toast('La démonstration est revenue à son état de départ.'); });
  }

  /* ---------- Lancement ---------- */
  const PAGES = {
    tableau: [pageTableau], commandes: [pageCommandes, brancherCommandes], produits: [pageProduits, brancherProduits], promotions: [pagePromos, brancherPromos],
    packs: [pagePacks, brancherPacks], fidelite: [pageFidelite, brancherFidelite], statistiques: [pageStats, brancherStats], demandes: [pageDemandes, brancherDemandes], reglages: [pageReglages, brancherReglages],
  };
  (PAGES[PAGE] || []).forEach(fn => fn());
  // Une autre page (le site, un autre onglet) a modifié les données : on relit
  window.addEventListener('storage', ev => { if (ev.key === M.CLE) { E = M.etat(); majNav(); const r = PAGES[PAGE]; if (r && !$('dialog[open]')) r[0](); } });
})();
