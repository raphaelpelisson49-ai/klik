// Calculs purs, testés par fabrique/tester.mjs (Node) et utilisés tels quels dans le navigateur.
// Retour : { titre, valeur, unite, lignes:[[libellé, valeur, unité]], phrase? }   unités : m = monnaie, p = %, n = nombre
export type Unite = "m" | "p" | "n";
export type Resultat = { titre: string; valeur: number | null; unite: Unite; lignes: [string, number, Unite][] };
// Les champs numériques arrivent en number, les listes en string : voir src/calculateurs/catalogue.ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Valeurs = Record<string, any>;

export const calculs: Record<string, (v: Valeurs) => Resultat> = {
  'interets-composes': v => {
    const i = v.taux / 100 / 12, n = Math.round(v.annees * 12);
    const f = Math.pow(1 + i, n);
    const total = v.capital * f + (i === 0 ? v.versement * n : v.versement * (f - 1) / i);
    const verse = v.capital + v.versement * n;
    return { titre: 'Capital final', valeur: total, unite: 'm', lignes: [['Total versé', verse, 'm'], ['Intérêts gagnés', total - verse, 'm']] };
  },
  'mensualite-pret': v => {
    const i = v.taux / 100 / 12, n = Math.round(v.annees * 12);
    const m = i === 0 ? v.montant / n : v.montant * i / (1 - Math.pow(1 + i, -n));
    return { titre: 'Mensualité hors assurance', valeur: m, unite: 'm', lignes: [['Total remboursé', m * n, 'm'], ['Coût des intérêts', m * n - v.montant, 'm'], ['Nombre de mensualités', n, 'n']] };
  },
  'capacite-emprunt-france': v => {
    const i = v.taux / 100 / 12, n = Math.round(v.annees * 12);
    const max = Math.max(0, v.revenus * 0.35 - v.credits);
    const k = (i === 0 ? 1 / n : i / (1 - Math.pow(1 + i, -n))) + v.assurance / 100 / 12;
    return { titre: 'Capital empruntable', valeur: max / k, unite: 'm', lignes: [['Mensualité maximale, assurance comprise', max, 'm'], ['Plafond de 35 % de vos revenus', v.revenus * 0.35, 'm'], ['Crédits déjà en cours', v.credits, 'm']] };
  },
  'tva-france': v => {
    const t = +v.taux / 100, ht = v.sens === 'ttc' ? v.montant / (1 + t) : v.montant;
    return { titre: v.sens === 'ttc' ? 'Montant HT' : 'Montant TTC', valeur: v.sens === 'ttc' ? ht : ht * (1 + t), unite: 'm', lignes: [['Hors taxe', ht, 'm'], ['TVA', ht * t, 'm'], ['Toutes taxes comprises', ht * (1 + t), 'm']] };
  },
  'cotisations-micro-entrepreneur-france': v => {
    const T = ({ vente: [12.3, 13.3], services: [21.2, 22.9], liberal: [25.6, 27.8], cipav: [23.2, 25.4] } as Record<string, number[]>)[v.activite];
    const taux = T[v.liberatoire === 'oui' ? 1 : 0], c = v.ca * taux / 100;
    return { titre: 'À payer', valeur: c, unite: 'm', lignes: [['Taux appliqué', taux, 'p'], ['Reste après prélèvement, avant vos frais', v.ca - c, 'm']] };
  },
  'livret-a-france': v => {
    const c = Math.min(v.montant, 22950), q = Math.min(24, Math.round(v.quinzaines)), g = c * 0.017 * q / 24;
    return { titre: 'Intérêts sur la période', valeur: g, unite: 'm', lignes: [['Somme prise en compte', c, 'm'], ['Quinzaines complètes', q, 'n'], ['Total avec intérêts', c + g, 'm']] };
  },
  'retenue-greve-fonction-publique-france': v => {
    let part;
    if (v.duree === 'jours') part = v.quantite / 30;
    else if (v.versant === 'etat') part = 1 / 30;
    else part = v.duree === 'demi' ? 1 / 60 : v.quantite / 151.67;
    part = Math.min(part, 1);
    const r = v.salaire * part;
    return { titre: 'Retenue brute', valeur: r, unite: 'm', lignes: [['Part du mois retenue', part * 100, 'p'], ['Brut restant ce mois-ci', v.salaire - r, 'm']] };
  },
  'heures-supplementaires-france': v => {
    const hs = Math.max(0, v.heures - 35), a = Math.min(hs, 8), b = hs - a;
    const pa = a * v.taux * 1.25, pb = b * v.taux * 1.5;
    return { titre: 'Brut des heures supplémentaires', valeur: pa + pb, unite: 'm', lignes: [['Heures majorées à 25 %', a, 'n'], ['Heures majorées à 50 %', b, 'n'], ['Brut total de la semaine', Math.min(v.heures, 35) * v.taux + pa + pb, 'm']] };
  },
  'pourcentages': v => {
    const r = v.mode === 'part' ? v.a * v.b / 100 : v.mode === 'quel' ? v.a / v.b * 100 : (v.b - v.a) / v.a * 100;
    return { titre: 'Résultat', valeur: r, unite: v.mode === 'part' ? 'n' : 'p', lignes: [] };
  },
  'objectif-epargne': v => {
    const i = v.taux / 100 / 12, n = Math.round(v.annees * 12), f = Math.pow(1 + i, n);
    const reste = Math.max(0, v.objectif - v.capital * f), m = i === 0 ? reste / n : reste * i / (f - 1);
    return { titre: 'À mettre de côté chaque mois', valeur: m, unite: 'm', lignes: [['Total versé', v.capital + m * n, 'm'], ['Nombre de versements', n, 'n']] };
  },
  'independance-financiere': v => {
    const cible = v.depenses * 12 / (v.retrait / 100), i = v.rendement / 100 / 12;
    let c = v.capital, n = 0;
    while (c < cible && n < 1200) { c = c * (1 + i) + v.versement; n++; }
    return { titre: 'Capital à atteindre', valeur: cible, unite: 'm', lignes: [n < 1200 ? ['Années nécessaires à ce rythme', n / 12, 'n'] : ['Années nécessaires : plus de', 100, 'n'], ['Dépenses annuelles couvertes', v.depenses * 12, 'm']] };
  },
  'seuil-de-rentabilite': v => {
    const marge = v.prix - v.cout;
    if (marge <= 0) return { titre: 'Seuil impossible à atteindre', valeur: null, unite: 'n', lignes: [['Marge par vente', marge, 'm']] };
    const q = Math.ceil(v.fixes / marge - 1e-9);
    return { titre: 'Ventes nécessaires par mois', valeur: q, unite: 'n', lignes: [['Marge par vente', marge, 'm'], ["Chiffre d'affaires au seuil", q * v.prix, 'm']] };
  },
  'marge-commerciale': v => {
    const m = v.vente - v.achat;
    return { titre: 'Marge brute', valeur: m, unite: 'm', lignes: [['Taux de marque (sur le prix de vente)', m / v.vente * 100, 'p'], ['Taux de marge (sur le coût)', m / v.achat * 100, 'p']] };
  },
  'prix-de-vente': v => {
    const x = v.cout / (1 - v.marque / 100); return { titre: 'Prix de vente HT', valeur: x, unite: 'm', lignes: [['Marge par vente', x - v.cout, 'm'], ['Coefficient multiplicateur', 1 / (1 - v.marque / 100), 'n']] };
  },
  'taux-horaire-independant': v => {
    const ca = (v.revenu + v.frais) / (1 - v.charges / 100), h = v.semaines * v.heures; return { titre: 'Taux horaire minimum HT', valeur: ca / h, unite: 'm', lignes: [["Chiffre d'affaires nécessaire par an", ca, 'm'], ['Heures facturées par an', h, 'n'], ['Équivalent pour 7 heures', ca / h * 7, 'm']] };
  },
  'valeur-vie-client': v => {
    const ca = v.panier * v.achats * v.annees; return { titre: 'Marge apportée par un client', valeur: ca * v.marge / 100, unite: 'm', lignes: [["Chiffre d'affaires par client", ca, 'm'], ['Marge par an', ca / (v.annees || 1) * v.marge / 100, 'm']] };
  },
  'cout-acquisition-client': v => {
    const c = v.depenses / v.clients; return { titre: 'Coût par nouveau client', valeur: c, unite: 'm', lignes: [['Marge restante par client', v.valeur - c, 'm'], ...(c > 0 ? [['Marge gagnée pour 1 dépensé', v.valeur / c, 'n'] as [string, number, Unite]] : [])] };
  },
  'roas-minimum': v => {
    const s = 100 / v.marge; return { titre: 'ROAS minimum', valeur: s, unite: 'n', lignes: [...(v.budget > 0 ? [['Votre ROAS actuel', v.ventes / v.budget, 'n'] as [string, number, Unite]] : []), ['Ventes nécessaires pour couvrir le budget', v.budget * s, 'm'], ['Résultat après publicité', v.ventes * v.marge / 100 - v.budget, 'm']] };
  },
  'retour-sur-investissement': v => {
    const g = v.gain * v.mois; return { titre: 'Retour sur investissement', valeur: (g - v.cout) / v.cout * 100, unite: 'p', lignes: [['Gain total sur la période', g, 'm'], ['Bénéfice', g - v.cout, 'm'], ...(v.gain > 0 ? [['Mois pour récupérer la mise', v.cout / v.gain, 'n'] as [string, number, Unite]] : [])] };
  },
  'taux-de-conversion': v => {
    const gain = (v.visites * v.vise / 100 - v.ventes) * v.panier; return { titre: 'Taux de conversion', valeur: v.ventes / v.visites * 100, unite: 'p', lignes: [['Valeur actuelle', v.ventes * v.panier, 'm'], ['Écart avec le taux visé', gain, 'm']] };
  },
  'visites-necessaires': v => {
    const c = Math.ceil(v.objectif / v.panier - 1e-9); return { titre: 'Visites nécessaires', valeur: Math.ceil(c / (v.taux / 100) - 1e-9), unite: 'n', lignes: [['Commandes nécessaires', c, 'n']] };
  },
  'remise-et-marge': v => {
    const reste = v.marge - v.remise; if (reste <= 0) return { titre: 'Vente à perte : aucun volume ne compense', valeur: null, unite: 'p', lignes: [["Marge restante sur l'ancien prix", reste, 'p']] }; return { titre: 'Ventes supplémentaires nécessaires', valeur: v.remise / reste * 100, unite: 'p', lignes: [['Nouvelle marge sur le prix remisé', reste / (100 - v.remise) * 100, 'p']] };
  },
  'rotation-des-stocks': v => {
    const m = (v.debut + v.fin) / 2, r = v.achats / m; return { titre: 'Rotations par an', valeur: r, unite: 'n', lignes: [['Stock moyen', m, 'm'], ['Jours moyens en stock', 365 / r, 'n']] };
  },
  'besoin-fonds-de-roulement': v => {
    const b = v.stocks + v.clients - v.fournisseurs; return { titre: 'Besoin en fonds de roulement', valeur: b, unite: 'm', lignes: [["En jours de chiffre d'affaires", b / v.ca * 365, 'n']] };
  },
  'delai-paiement-clients': v => {
    const j = v.creances / v.ca * 365; return { titre: 'Délai moyen en jours', valeur: j, unite: 'n', lignes: [['Argent libéré au délai visé', Math.max(0, v.creances - v.ca * v.vise / 365), 'm']] };
  },
  'autonomie-tresorerie': v => {
    const p = v.sorties - v.entrees; if (p <= 0) return { titre: 'Votre trésorerie ne diminue pas', valeur: null, unite: 'n', lignes: [['Excédent par mois', -p, 'm']] }; return { titre: 'Mois de trésorerie', valeur: v.tresorerie / p, unite: 'n', lignes: [['Baisse par mois', p, 'm'], ['Mois sans aucun encaissement', v.tresorerie / v.sorties, 'n']] };
  },
  'amortissement-lineaire': v => {
    const a = Math.max(0, v.valeur - v.residuelle) / v.duree, f = a * Math.min(v.ecoule, v.duree); return { titre: 'Charge par année pleine', valeur: a, unite: 'm', lignes: [['Amortissements cumulés', f, 'm'], ['Valeur nette comptable', v.valeur - f, 'm']] };
  },
  'commission-vendeur': v => {
    const b = Math.max(0, v.ventes - v.seuil), c = b * v.taux / 100; return { titre: 'Rémunération brute du mois', valeur: v.fixe + c, unite: 'm', lignes: [['Ventes qui donnent droit à commission', b, 'm'], ['Commission', c, 'm']] };
  },
  'cout-rendez-vous-manques': v => {
    const n = v.rdv * v.absents / 100, p = n * v.valeur * v.semaines; return { titre: "Chiffre d'affaires perdu par an", valeur: p, unite: 'm', lignes: [['Absences par semaine', n, 'n'], ['Récupérable avec des rappels', p * v.evites / 100, 'm']] };
  },
  'commission-plateforme': v => {
    const c = v.prix * v.commission / 100, r = v.prix - c - v.matiere - v.frais, direct = v.prix - v.matiere - v.frais; return { titre: 'Reste par vente', valeur: r, unite: 'm', lignes: [['Commission', c, 'm'], ['Reste en vente directe', direct, 'm'], ...(1 - v.commission / 100 > 0 ? [['Prix à afficher pour garder la même marge', v.prix / (1 - v.commission / 100), 'm'] as [string, number, Unite]] : [])] };
  },
  'ratio-cout-matiere': v => {
    return { titre: 'Ratio coût matière', valeur: v.matiere / v.prix * 100, unite: 'p', lignes: [['Marge brute par plat', v.prix - v.matiere, 'm'], ['Prix HT pour le ratio visé', v.matiere / (v.cible / 100), 'm']] };
  },
  'croissance-annuelle-moyenne': v => {
    const t = Math.pow(v.fin / v.debut, 1 / v.annees) - 1; return { titre: 'Croissance moyenne par an', valeur: t * 100, unite: 'p', lignes: [['Croissance totale', (v.fin / v.debut - 1) * 100, 'p'], ["Valeur dans un an au même rythme", v.fin * (1 + t), 'm']] };
  },
  'cout-reunion': v => {
    const c = v.personnes * v.cout * v.minutes / 60; return { titre: "Coût d'une réunion", valeur: c, unite: 'm', lignes: [['Coût par an', c * v.frequence, 'm'], ['Heures de travail par an', v.personnes * v.minutes / 60 * v.frequence, 'n']] };
  },
  'rendement-locatif': v => {
    const c = v.prix + v.frais, l = v.loyer * (12 - v.vacance); return { titre: 'Rendement net de charges', valeur: (l - v.charges) / c * 100, unite: 'p', lignes: [['Rendement brut', v.loyer * 12 / v.prix * 100, 'p'], ['Coût total', c, 'm'], ['Revenu annuel après charges', l - v.charges, 'm']] };
  },
  'capital-restant-du': v => {
    const i = v.taux / 1200, n = Math.round(v.annees * 12), k = Math.min(Math.round(v.mois), n), m = i ? v.montant * i / (1 - Math.pow(1 + i, -n)) : v.montant / n, f = Math.pow(1 + i, k), r = Math.max(0, i ? v.montant * f - m * (f - 1) / i : v.montant - m * k); return { titre: 'Capital restant dû', valeur: r, unite: 'm', lignes: [['Capital déjà remboursé', v.montant - r, 'm'], ['Intérêts déjà payés', m * k - (v.montant - r), 'm'], ['Mensualité', m, 'm']] };
  },
  'remboursement-anticipe': v => {
    const i = v.taux / 1200, m = i ? v.capital * i / (1 - Math.pow(1 + i, -v.mois)) : v.capital / v.mois, c = Math.max(0, v.capital - v.verse), n = c === 0 ? 0 : i ? -Math.log(1 - c * i / m) / Math.log(1 + i) : c / m, e = m * v.mois - v.capital - (m * n - c); return { titre: 'Économie après pénalités', valeur: e - v.penalite, unite: 'm', lignes: [['Intérêts évités', e, 'm'], ['Mois gagnés', v.mois - n, 'n'], ['Mensualité conservée', m, 'm']] };
  },
  'remboursement-dette': v => {
    const i = v.taux / 1200; if (v.dette > 0 && v.paiement <= v.dette * i) return { titre: 'Ce paiement ne couvre pas les intérêts', valeur: null, unite: 'n', lignes: [['Intérêts du premier mois', v.dette * i, 'm']] }; let r = v.dette, n = 0, t = 0; while (r > 0.005 && n < 1200) { r *= 1 + i; const p = Math.min(r, v.paiement); r -= p; t += p; n++; } return { titre: 'Nombre de mois', valeur: n, unite: 'n', lignes: [['Total payé', t, 'm'], ['Intérêts', t - v.dette, 'm']] };
  },
  'inflation-pouvoir-achat': v => {
    const f = Math.pow(1 + v.inflation / 100, v.annees); return { titre: "Pouvoir d'achat restant", valeur: v.somme / f, unite: 'm', lignes: [["Perte de pouvoir d'achat", v.somme - v.somme / f, 'm'], ['Somme nécessaire pour acheter autant', v.somme * f, 'm']] };
  },
  'duree-doublement': v => {
    const a = Math.log(2) / Math.log(1 + v.taux / 100); return { titre: 'Années pour doubler', valeur: a, unite: 'n', lignes: [['Estimation avec la règle des 72', 72 / v.taux, 'n'], ['Capital doublé', v.capital * 2, 'm']] };
  },
  'interets-simples': v => {
    const i = v.capital * v.taux / 100 * v.jours / Number(v.base); return { titre: 'Intérêts', valeur: i, unite: 'm', lignes: [['Total', v.capital + i, 'm'], ['Intérêts par jour', v.capital * v.taux / 100 / Number(v.base), 'm']] };
  },
  'rendement-reel': v => {
    const r = ((1 + v.rendement / 100) * (1 - v.frais / 100) / (1 + v.inflation / 100) - 1) * 100; return { titre: 'Rendement réel par an', valeur: r, unite: 'p', lignes: [["Gain réel la première année", v.capital * r / 100, 'm']] };
  },
  'impact-frais-placement': v => {
    const fin = (t: number) => { const i = t / 1200, n = Math.round(v.annees * 12), f = Math.pow(1 + i, n); return v.capital * f + (i ? v.versement * (f - 1) / i : v.versement * n); }; const s = fin(v.rendement), a = fin(v.rendement - v.frais); return { titre: 'Coût des frais', valeur: s - a, unite: 'm', lignes: [['Capital sans frais', s, 'm'], ['Capital avec frais', a, 'm'], ['Part du capital perdue', s ? (s - a) / s * 100 : 0, 'p']] };
  },
  'epargne-de-precaution': v => {
    const c = v.depenses * v.mois, m = Math.max(0, c - v.deja); return { titre: 'Montant à viser', valeur: c, unite: 'm', lignes: [['Reste à épargner', m, 'm'], ...(v.versement > 0 ? [['Mois nécessaires', Math.ceil(m / v.versement - 1e-9), 'n'] as [string, number, Unite]] : [])] };
  },
  'plus-value': v => {
    const c = v.quantite * v.achat + v.frais, g = v.quantite * v.vente - c; return { titre: 'Gain ou perte avant impôt', valeur: g, unite: 'm', lignes: [['Coût total', c, 'm'], ...(c > 0 ? [['Rendement', g / c * 100, 'p'] as [string, number, Unite]] : []), ...(v.quantite > 0 ? [['Prix de vente pour ne rien perdre', c / v.quantite, 'm'] as [string, number, Unite]] : [])] };
  },
  'salaire-horaire-mensuel': v => {
    const m = v.horaire * v.heures * 52 / 12; return { titre: 'Salaire mensuel', valeur: m, unite: 'm', lignes: [['Salaire annuel', m * 12, 'm'], ['Heures par mois en moyenne', v.heures * 52 / 12, 'n']] };
  },
  'salaire-temps-partiel': v => {
    const p = v.heures / v.hplein; return { titre: 'Salaire à temps partiel', valeur: v.plein * p, unite: 'm', lignes: [['Part du temps plein', p * 100, 'p'], ['Différence par mois', v.plein * (1 - p), 'm']] };
  },
  'augmentation-salaire': v => {
    const g = v.salaire * v.hausse / 100; return { titre: 'Nouveau salaire mensuel', valeur: v.salaire + g, unite: 'm', lignes: [['Gain par mois', g, 'm'], ['Gain sur 12 mois', g * 12, 'm'], ['Hausse réelle après inflation', ((1 + v.hausse / 100) / (1 + v.inflation / 100) - 1) * 100, 'p']] };
  },
  'regle-de-trois': v => {
    return { titre: 'Correspond à', valeur: v.b * v.c / v.a, unite: 'n', lignes: [['Valeur pour 1', v.b / v.a, 'n']] };
  },
  'remises-successives': v => {
    const f = v.prix * (1 - v.r1 / 100) * (1 - v.r2 / 100); return { titre: 'Prix final', valeur: f, unite: 'm', lignes: [['Économie', v.prix - f, 'm'], ['Remise réelle', (1 - (1 - v.r1 / 100) * (1 - v.r2 / 100)) * 100, 'p']] };
  },
  'comparer-prix-kilo': v => {
    const a = v.p1 / v.q1 * 1000, b = v.p2 / v.q2 * 1000; return { titre: a === b ? 'Les deux formats se valent' : a < b ? 'Le format A est le moins cher, au kilo ou au litre' : 'Le format B est le moins cher, au kilo ou au litre', valeur: Math.min(a, b), unite: 'm', lignes: [['Prix A pour 1 000', a, 'm'], ['Prix B pour 1 000', b, 'm'], ...(Math.max(a, b) > 0 ? [['Écart', Math.abs(a - b) / Math.max(a, b) * 100, 'p'] as [string, number, Unite]] : [])] };
  },
  'cout-trajet-voiture': v => {
    const q = v.km * v.conso / 100, c = q * v.prix + v.peage; return { titre: 'Coût du trajet', valeur: c, unite: 'm', lignes: [['Litres ou kWh consommés', q, 'n'], ['Part par personne', c / v.personnes, 'm'], ['Carburant pour 100 km', v.conso * v.prix, 'm']] };
  },
  'consommation-electrique': v => {
    const k = v.watts / 1000 * v.heures * v.jours; return { titre: 'Coût par an', valeur: k * v.prix, unite: 'm', lignes: [['Consommation en kWh', k, 'n'], ['Coût par heure', v.watts / 1000 * v.prix, 'm']] };
  },
  'partage-addition': v => {
    const p = v.total * v.pourboire / 100; return { titre: 'Part de chacun', valeur: (v.total + p) / v.personnes, unite: 'm', lignes: [['Pourboire total', p, 'm'], ['Total avec pourboire', v.total + p, 'm']] };
  },
  'allure-course': v => {
    const a = v.minutes / v.km; return { titre: 'Minutes par kilomètre', valeur: a, unite: 'n', lignes: [['Soit, en secondes par kilomètre', Math.round(a * 60), 'n'], ['Vitesse en km/h', 60 / a, 'n'], ["Minutes pour l'autre distance à cette allure", a * v.autre, 'n']] };
  },
  'quantite-peinture': v => {
    const m = Math.max(0, 2 * (v.longueur + v.largeur) * v.hauteur - v.ouvertures); return { titre: 'Litres de peinture', valeur: m * v.couches / v.rendement, unite: 'n', lignes: [['Surface des murs en m²', m, 'n'], ['Surface à peindre avec les couches', m * v.couches, 'n']] };
  },
  'quantite-carrelage': v => {
    const q = Math.ceil(v.surface * (1 + v.pertes / 100) / (v.longueur * v.largeur / 10000) - 1e-9); return { titre: 'Carreaux nécessaires', valeur: q, unite: 'n', lignes: [['Cartons à acheter', Math.ceil(q / v.carton), 'n'], ['Surface avec chutes en m²', v.surface * (1 + v.pertes / 100), 'n']] };
  },
  'volume-beton': v => {
    const m = v.longueur * v.largeur * v.epaisseur / 100 * (1 + v.pertes / 100); return { titre: 'Volume en m³', valeur: m, unite: 'n', lignes: [['En litres', m * 1000, 'n'], ['Sacs nécessaires', Math.ceil(m * 1000 / v.sac - 1e-9), 'n']] };
  },
  'temps-telechargement': v => {
    const s = v.taille * 8000 / (v.debit * v.efficacite / 100); return { titre: 'Durée en minutes', valeur: s / 60, unite: 'n', lignes: [['Durée en heures', s / 3600, 'n'], ['Débit utile en Mo/s', v.debit * v.efficacite / 100 / 8, 'n']] };
  },
  'indemnite-licenciement-france': v => {
    const a = Math.floor(v.annees) + Math.min(11, Math.floor(v.mois)) / 12, r = Math.max(v.douze, v.trois);
    if (a < 8 / 12) return { titre: "Moins de 8 mois d'ancienneté : pas d'indemnité légale", valeur: null, unite: 'm', lignes: [] };
    const x = r * (Math.min(a, 10) / 4 + Math.max(0, a - 10) / 3);
    return { titre: 'Indemnité légale minimale brute', valeur: x, unite: 'm', lignes: [['Salaire de référence retenu', r, 'm'], ['Équivalent en mois de salaire', r ? x / r : 0, 'n']] };
  },
  'conges-payes-france': v => {
    const j = Math.min(30, Math.ceil(v.mois * 2.5 - 1e-9));
    return { titre: 'Jours ouvrables acquis', valeur: j, unite: 'n', lignes: [['Soit, en semaines', j / 6, 'n'], ['Jours restants', j - v.pris, 'n']] };
  }
};
calculs['tva-suisse'] = calculs['tva-belgique'] = calculs['tva-france'];
