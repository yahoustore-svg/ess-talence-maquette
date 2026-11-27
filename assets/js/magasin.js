/* Le marché du coin : données partagées entre le site et l'espace de gestion (démonstration enregistrée dans le navigateur).
   Version réelle : ces données vivent dans une base sur un serveur, derrière une connexion sécurisée, et la caisse alimente les ventes.
   La démonstration « vit » : à chaque ouverture, les ventes du magasin depuis la dernière visite sont simulées, heure par heure. */
(() => {
  const CLE = 'mdc-gestion-v3';
  const CAT = window.MDC_CATALOGUE || { produits: [], rayons: [], colis: [] };
  const JOUR = 864e5, HEURE = 36e5;
  const euros = n => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €';
  const arrondi = (n, pas = 0.1) => Math.round(Math.round(n / pas) * pas * 100) / 100;
  const iso = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const auj = () => iso(Date.now());
  const minuit = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const lire = () => { try { const v = localStorage.getItem(CLE); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const sauver = e => { try { localStorage.setItem(CLE, JSON.stringify(e)); return true; } catch (er) { return false; } };
  const SANS_PHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#edeff0"/><path d="M150 230c0-40 22-70 50-70s50 30 50 70" fill="none" stroke="#c9ced2" stroke-width="10"/><text x="200" y="290" font-family="Arial" font-size="26" fill="#5a5350" text-anchor="middle">Photo à venir</text></svg>');
  const fmtJour = t => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(t));

  /* ---------- Simulation déterministe ---------- */
  function prng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const NOMS = ['Yacine B.', 'Fatima Z.', 'Sarah K.', 'Bilal H.', 'Amina D.', 'Nadia T.', 'Rachid O.', 'Inès B.', 'Kamel S.', 'Sofiane M.', 'Leïla A.', 'Thomas P.', 'Mériem C.', 'Hakim F.', 'Julie V.', 'Youssef N.', 'Samira G.', 'Omar K.', 'Lucie D.', 'Farid B.', 'Nora E.', 'Walid H.', 'Mohamed A.', 'Aïcha R.', 'Karim L.', 'Sabrina M.'];
  const LIBRES = ['Hamid S.', 'Claire B.', 'Ibrahim D.', 'Sonia L.', 'Malik T.', 'Élodie R.'];
  const POIDS_RAYON = { volaille: 5, 'boeuf-veau': 4, agneau: 4, preparations: 4, epicerie: 3, 'fruits-legumes': 3, epices: 2, frais: 2, surgeles: 2, abats: 1, boissons: 1, bazar: 0.4 };
  const VEDETTES = ['cuisses-poulet', 'viande-hachee', 'merguez', 'cotelettes-agneau', 'brochettes-poulet', 'semoule-fine', 'poulet-entier', 'escalopes-poulet'];
  let SAC = null;
  const sac = () => SAC || (SAC = CAT.produits.flatMap(p => Array(Math.ceil((POIDS_RAYON[p.rayon] || 1) * (VEDETTES.includes(p.id) ? 3 : 1) * 2)).fill(p)));
  const choix = (r, a) => a[Math.floor(r() * a.length)];
  function choisirClient(r, clients, t) { // les habitués reviennent plus souvent ; certains ne viennent plus
    const graines = clients.filter(c => c.g && (!c.arret || t < c.arret) && new Date(c.inscrit).getTime() <= t);
    const total = graines.reduce((s, c, i) => s + 1 / (1 + i * 0.12), 0); let x = r() * total;
    for (let i = 0; i < graines.length; i++) { x -= 1 / (1 + i * 0.12); if (x <= 0) return graines[i].id; }
    return graines[0]?.id || null;
  }
  function panier(r, carte = false) {
    const lignes = [], nl = 2 + Math.floor(r() * 4) + (carte ? 1 : 0);
    for (let l = 0; l < nl; l++) {
      const p = choix(r, sac()); if (lignes.some(x => x.id === p.id)) continue;
      const q = p.unite === 'kg' ? choix(r, [0.5, 1, 1, 1.5, 2]) : choix(r, [1, 1, 1, 2, 3]);
      lignes.push({ id: p.id, nom: p.nom, prix: p.prix, unite: p.unite, qte: q });
    }
    const horsSaison = CAT.colis.filter(c => c.id !== 'colis-ramadan');
    if (horsSaison.length && r() < 0.04) { const c = choix(r, horsSaison); lignes.push({ id: c.id, nom: `${c.nom} (${c.poids})`, prix: c.prix, unite: 'colis', qte: 1 }); }
    return lignes;
  }
  const totalLignes = l => Math.round(l.reduce((s, x) => s + (x.prix || 0) * x.qte, 0) * 100) / 100;
  function statutSimule(v, t) { // une commande simulée avance seule ; celles du site ou touchées par l'équipe, non
    if (!v.g || v.manuel || v.canal !== 'retrait' || v.statut === 'annulee') return;
    const d = v.retraitDebut;
    v.statut = t >= d + 2.5 * HEURE ? 'retiree' : t >= d ? 'prete' : t >= d - 1.5 * HEURE ? 'preparation' : 'recue';
  }
  // Ventes du magasin entre deux instants (heure par heure, aux heures d'ouverture), et commandes de la veille au soir
  function simuler(e, de, a) {
    const ouvre = e.reglages.ouvre || 8, ferme = e.reglages.ferme || 20;
    let n = e.compteur || 1;
    const ajoute = v => { v.id = 'V' + String(n++).padStart(4, '0'); e.ventes.push(v); };
    for (let h = Math.floor(de / HEURE) * HEURE; h < a; h += HEURE) {
      const d = new Date(h), hr = d.getHours(), jourSem = d.getDay(), r = prng(Math.floor(h / HEURE));
      if (hr === 21 && h + 30 * 6e4 > de && h + 30 * 6e4 <= a) { // commandes envoyées le soir pour le lendemain
        for (let k = 0; k < 2 + Math.floor(r() * 2); k++) {
          const carte = r() < 0.55, lignes = panier(r, carte), debut = minuit(h + JOUR) + choix(r, [10, 12, 16, 18]) * HEURE;
          const v = { date: new Date(h + (20 + Math.floor(r() * 39)) * 6e4).toISOString(), canal: 'retrait', client: carte ? choisirClient(r, e.clients, h) : null, lignes, total: totalLignes(lignes), retraitDebut: debut, jour: fmtJour(debut), creneau: `${new Date(debut).getHours()} h – ${new Date(debut).getHours() + 2} h`, g: 1 };
          if (!carte) v.nomLibre = choix(r, LIBRES);
          statutSimule(v, a); ajoute(v);
        }
      }
      if (hr < ouvre || hr >= ferme) continue;
      const pointe = [11, 12, 17, 18].includes(hr) ? 1.7 : 1, weekend = [5, 6, 0].includes(jourSem) ? 1.35 : 1;
      const nb = Math.floor(r() * 2.2 * pointe * weekend + 0.3);
      for (let k = 0; k < nb; k++) {
        const t = h + Math.floor(r() * 60) * 6e4; if (t <= de || t > a) continue;
        const carte = r() < 0.5, lignes = panier(r, carte), enLigne = r() < 0.3;
        const v = { date: new Date(t).toISOString(), canal: 'magasin', client: carte ? choisirClient(r, e.clients, t) : null, lignes, total: totalLignes(lignes), g: 1 };
        if (enLigne) {
          const d2 = new Date(t + 2 * HEURE); let hd = d2.getHours() + (d2.getMinutes() ? 1 : 0); if (hd % 2) hd++; const debut = minuit(t) + hd * HEURE;
          if (hd >= ouvre && hd <= ferme - 2 && minuit(debut) === minuit(t)) { Object.assign(v, { canal: 'retrait', retraitDebut: debut, jour: fmtJour(debut), creneau: `${hd} h – ${hd + 2} h` }); if (!carte) v.nomLibre = choix(r, LIBRES); statutSimule(v, a); }
        }
        ajoute(v);
      }
    }
    e.compteur = n;
    e.ventes.sort((x, y) => x.date < y.date ? -1 : 1);
  }
  function graines() {
    const r = prng(2021), maintenant = Date.now();
    const clients = NOMS.map((nom, i) => ({ id: 'c' + (i + 1), nom, tel: `06 ${10 + Math.floor(r() * 89)} ${10 + Math.floor(r() * 89)} ·· ··`, carte: `MDC ${String(2600 + i * 37).padStart(4, '0')} ${1000 + Math.floor(r() * 8999)}`, inscrit: iso(maintenant - (40 + Math.floor(r() * 300)) * JOUR), notif: r() > 0.15, proximite: r() > 0.5, g: 1 }));
    clients.slice(-3).forEach((c, k) => { c.inscrit = iso(maintenant - (3 + k * 5) * JOUR); });
    [16, 17, 18, 19].forEach((i, k) => { clients[i].arret = maintenant - (23 + k * 2) * JOUR; });
    const debut = iso(maintenant - 3 * JOUR), fin = iso(maintenant + 4 * JOUR);
    const promos = CAT.produits.filter(p => p.badge === 'promo').map((p, i) => ({ id: 'P' + (i + 1), produit: p.id, prixPromo: p.prix, prixAvant: arrondi(p.prix * 1.18), debut, fin, texte: 'Promo de la semaine', g: 1 }));
    promos.push({ id: 'P90', produit: 'souris-agneau', prixPromo: 14.9, prixAvant: 17.9, debut: iso(maintenant + 1 * JOUR), fin: iso(maintenant + 3 * JOUR), texte: 'Spécial week-end', g: 1 });
    promos.push({ id: 'P91', produit: 'poulet-entier', prixPromo: 6.5, prixAvant: 7.9, debut: iso(maintenant - 12 * JOUR), fin: iso(maintenant - 6 * JOUR), texte: 'Promo de la semaine', g: 1 });
    const surcharges = {};
    promos.filter(p => p.id !== 'P90' && p.id !== 'P91').forEach(pr => { surcharges[pr.produit] = { prix: pr.prixAvant }; });
    CAT.produits.filter(p => p.badge === 'nouveau').forEach(p => { surcharges[p.id] = { ...(surcharges[p.id] || {}), badge: 'nouveau' }; });
    surcharges.bananes = { ...(surcharges.bananes || {}), dispo: false };
    const J = k => new Date(maintenant - k * JOUR).toISOString();
    const demandes = [
      { id: 'D1', type: 'aid', date: J(2), nom: 'Yacine B.', tel: '06 21 ·· ·· ··', detail: 'Agneau entier · 20 à 23 kg · découpe classique · 1er jour de l’Aïd, 10 h – 12 h', statut: 'nouvelle', g: 1 },
      { id: 'D2', type: 'aid', date: J(5), nom: 'Fatima Z.', tel: '07 44 ·· ·· ··', detail: 'Demi-agneau · en morceaux pour le couscous · 2e jour, 8 h – 10 h', statut: 'rappelee', g: 1 },
      { id: 'D3', type: 'pro', date: J(1), nom: 'Snack Le Bosphore, Bègles', tel: '05 56 ·· ·· ··', detail: '20 kg de viande hachée et 10 kg d’escalopes de poulet par semaine, livraison le lundi', statut: 'nouvelle', g: 1 },
      { id: 'D4', type: 'contact', date: J(3), nom: 'Claire B.', tel: 'claire.b@…', detail: 'Faites-vous des colis pour 20 personnes (fête d’école) ?', statut: 'traitee', g: 1 },
      { id: 'D5', type: 'emploi', date: J(6), nom: 'Ibrahim D.', tel: '06 58 ·· ·· ··', detail: 'Boucher, 6 ans d’expérience en découpe de carcasse, disponible le week-end', statut: 'nouvelle', g: 1 },
      { id: 'D6', type: 'contact', date: J(0.4), nom: 'Nora E.', tel: '07 12 ·· ·· ··', detail: 'Avez-vous de l’agneau de lait cette semaine ?', statut: 'nouvelle', g: 1 },
    ];
    const notifs = [
      { id: 'N2', date: J(4), cible: 'tous', texte: 'Ce week-end : brochettes marinées à prix doux, jusqu’à dimanche 20 h.', envoyes: clients.filter(c => c.notif).length, g: 1 },
      { id: 'N1', date: J(11), cible: 'inactifs', texte: 'Ça fait longtemps ! 5 € offerts sur votre prochain passage, jusqu’à dimanche.', envoyes: 6, g: 1 },
    ];
    const e = {
      version: 3, cree: new Date(maintenant).toISOString(), surcharges, ajoutes: [], promos, packs: [], packsSurcharges: {}, clients, ventes: [], demandes, notifs,
      reglages: { annonce: '', whatsapp: '', delai: 2, ouvre: 8, ferme: 20, pointsParEuro: 1, seuil: 100, ramadanDouble: true, code: '2021' },
    };
    simuler(e, maintenant - 30 * JOUR, maintenant); e.jusqua = maintenant;
    return e;
  }
  function etat() {
    let e = lire();
    if (!e || e.version !== 3) { e = graines(); sauver(e); return e; }
    const t = Date.now();
    if (t - (e.jusqua || 0) > 5 * 6e4) {
      e.ventes.forEach(v => statutSimule(v, t));
      simuler(e, Math.max(e.jusqua || 0, t - 30 * JOUR), t); e.jusqua = t;
      const limite = t - 45 * JOUR; e.ventes = e.ventes.filter(v => !v.g || new Date(v.date).getTime() >= limite);
      sauver(e);
    }
    return e;
  }

  /* ---------- Lecture fusionnée ---------- */
  const promoActive = (e, id, jour = auj()) => (e.promos || []).find(p => p.produit === id && p.debut <= jour && p.fin >= jour && !p.terminee);
  function produits(e = etat()) {
    const base = CAT.produits.map(p => ({ ...p, img: `assets/produits/${p.id}-400.jpg`, base: true, ...(e.surcharges[p.id] || {}) }));
    const tous = base.concat((e.ajoutes || []).map(p => ({ ...p, base: false })));
    return tous.map(p => { const pr = promoActive(e, p.id); return { ...p, dispo: p.dispo !== false, masque: !!p.masque, promo: pr || null, prixAffiche: pr ? pr.prixPromo : p.prix, tampon: pr ? 'promo' : (p.badge === 'nouveau' ? 'nouveau' : null) }; });
  }
  const image = (p, racine = '') => p.photo || (p.base ? racine + p.img : SANS_PHOTO);
  const libelle = p => p.unite === 'kg' ? '/kg' : (p.libelle || p.unite);
  function packs(e = etat()) {
    const base = (CAT.colis || []).map(c => ({ ...c, base: true, actif: true, ...(e.packsSurcharges[c.id] || {}) }));
    return base.concat(e.packs || []).filter(c => !c.supprime);
  }
  const imagePack = (c, racine = '') => c.photo || racine + `assets/produits/${c.img}-400.jpg`;
  const client = (e, id) => e.clients.find(c => c.id === id);
  const vendue = v => v.statut !== 'annulee' && (v.canal !== 'retrait' || v.statut === 'retiree');
  function statsClient(e, id) {
    const v = e.ventes.filter(x => x.client === id && vendue(x));
    const total = v.reduce((s, x) => s + x.total, 0), parProduit = {};
    v.forEach(x => x.lignes.forEach(l => { if (l.id) parProduit[l.nom] = (parProduit[l.nom] || 0) + 1; }));
    const favoris = Object.entries(parProduit).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    const c = client(e, id), seuil = e.reglages.seuil || 100, gagnes = Math.floor(total * (e.reglages.pointsParEuro || 1));
    let utilises = -(c?.ajustement || 0);
    if (c?.g) utilises += Math.floor(Math.floor(Math.max(0, gagnes - utilises) / seuil) / 2) * 2 * seuil;
    const pts = Math.max(0, gagnes - utilises);
    return { achats: v.length, total, points: pts, cagnotte: Math.floor(pts / seuil) * 5, offert: Math.floor(utilises / seuil) * 5, dernier: v.length ? v[v.length - 1].date : null, favoris, ventes: v };
  }
  /* ---------- Écritures depuis le site public ---------- */
  const chiffres = s => (s || '').replace(/\D/g, '');
  function enregistrerCommande(cmd) {
    const e = etat(), tel = chiffres(cmd.tel);
    const c = tel ? e.clients.find(x => x.telComplet === tel) : null;
    const v = { id: 'W' + String(Date.now()).slice(-6), date: new Date().toISOString(), canal: 'retrait', client: c ? c.id : null, nomLibre: c ? undefined : cmd.nom, telLibre: cmd.tel, lignes: cmd.lignes, total: totalLignes(cmd.lignes), jour: cmd.jour, creneau: cmd.creneau, note: cmd.note, statut: 'recue', duSite: true };
    e.ventes.push(v); sauver(e); return v;
  }
  function enregistrerCarte({ prenom, tel, num, notif, proximite }) {
    const e = etat(), t = chiffres(tel);
    let c = e.clients.find(x => x.telComplet && x.telComplet === t);
    if (!c) { c = { id: 'w' + String(Date.now()).slice(-7), nom: prenom || 'Client', tel: (tel || '').replace(/\s+/g, '').replace(/(\d{2})(?=\d)/g, '$1 ').trim(), telComplet: t, carte: num, inscrit: auj(), notif: !!notif, proximite: !!proximite, duSite: true }; e.clients.push(c); }
    e.ventes.forEach(v => { if (!v.client && t && chiffres(v.telLibre) === t) v.client = c.id; }); // ses commandes passées rejoignent la carte
    sauver(e); return c;
  }
  function enregistrerDemande(d) { const e = etat(); e.demandes.unshift({ id: 'D' + String(Date.now()).slice(-6), date: new Date().toISOString(), statut: 'nouvelle', ...d }); sauver(e); }

  window.MDC = { CLE, CAT, JOUR, HEURE, SANS_PHOTO, etat, sauver, graines, produits, packs, promoActive, image, imagePack, libelle, client, statsClient, vendue,
    enregistrerCommande, enregistrerCarte, enregistrerDemande, euros, iso, auj, minuit, arrondi, fmtJour,
    reinitialiser() { const e = graines(); sauver(e); return e; } };
})();
