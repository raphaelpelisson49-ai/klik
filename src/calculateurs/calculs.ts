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
  },
  'impot-revenu-france': v => {
    const bareme = (q: number) => [[11600, 29579, .11], [29579, 84577, .3], [84577, 181917, .41], [181917, Infinity, .45]].reduce((t, [a, b, x]) => t + Math.max(0, Math.min(q, b) - a) * x, 0);
    const couple = v.situation === 'couple', e = Math.floor(v.enfants);
    if (!couple && e > 0) return { titre: 'Parent isolé : cas non traité ici, voir la fiche officielle', valeur: null, unite: 'm', lignes: [] };
    const base = couple ? 2 : 1, demi = e <= 2 ? e : 2 + (e - 2) * 2, parts = base + demi / 2;
    const brut = Math.max(bareme(v.revenu / parts) * parts, bareme(v.revenu / base) * base - 1807 * demi);
    const decote = brut <= (couple ? 3277 : 1982) ? Math.min(brut, Math.max(0, (couple ? 1483 : 897) - brut * .4525)) : 0, net = brut - decote;
    return { titre: "Impôt estimé, avant réductions et crédits d'impôt", valeur: net, unite: 'm', lignes: [['Impôt brut', brut, 'm'], ['Décote', decote, 'm'], ['Nombre de parts', parts, 'n'], ["Taux moyen d'imposition", v.revenu ? net / v.revenu * 100 : 0, 'p']] };
  },
  'prime-precarite-cdd-france': v => { const x = v.remuneration * Number(v.taux) / 100; return { titre: 'Indemnité de fin de contrat brute', valeur: x, unite: 'm', lignes: [['Rémunération et indemnité', v.remuneration + x, 'm']] }; },
  'emoluments-notaire-france': v => {
    const x = [[0, 6500, 3.87], [6500, 17000, 1.596], [17000, 60000, 1.064], [60000, Infinity, .799]].reduce((t, [a, b, k]) => t + Math.max(0, Math.min(v.prix, b) - a) * k / 100, 0);
    return { titre: 'Émoluments du notaire TTC', valeur: x * 1.2, unite: 'm', lignes: [['Émoluments hors taxe', x, 'm'], ['TVA à 20 %', x * .2, 'm'], ['Part du prix de vente', v.prix ? x * 120 / v.prix : 0, 'p']] };
  },
  'avis-google-necessaires': v => {
    const x = v.cible <= v.note ? 0 : Math.ceil((v.cible - v.note) * v.nombre / (5 - v.cible) - 1e-9);
    return { titre: 'Avis 5 étoiles à recevoir', valeur: x, unite: 'n', lignes: [["Nombre total d'avis ensuite", v.nombre + x, 'n'], ['Note moyenne atteinte', v.nombre + x ? (v.note * v.nombre + 5 * x) / (v.nombre + x) : 0, 'n']] };
  },
  'cout-pour-mille-cpm': v => { if (!v.impressions) return { titre: 'Indiquez un nombre d\'affichages', valeur: null, unite: 'm', lignes: [] }; return { titre: 'Coût pour 1 000 affichages', valeur: v.budget / v.impressions * 1000, unite: 'm', lignes: [['Coût par clic', v.clics ? v.budget / v.clics : 0, 'm'], ['Taux de clic', v.clics / v.impressions * 100, 'p']] }; },
  'taux-engagement': v => ({ titre: "Taux d'engagement", valeur: v.abonnes ? (v.jaime + v.commentaires + v.partages) / v.abonnes * 100 : null, unite: 'p', lignes: [['Total des interactions', v.jaime + v.commentaires + v.partages, 'n']] }),
  'coefficient-multiplicateur': v => { const ht = v.vente / (1 + v.tva / 100); return { titre: 'Coefficient multiplicateur', valeur: v.achat ? v.vente / v.achat : null, unite: 'n', lignes: [['Prix de vente hors taxe', ht, 'm'], ['Marge brute par vente', ht - v.achat, 'm'], ['Taux de marque', ht ? (ht - v.achat) / ht * 100 : 0, 'p']] }; },
  'panier-moyen': v => { const x = v.ventes ? v.ca / v.ventes : null; return { titre: 'Panier moyen', valeur: x, unite: 'm', lignes: x === null ? [] : [['Panier visé', x * (1 + v.hausse / 100), 'm'], ["Chiffre d'affaires en plus, à ventes égales", v.ca * v.hausse / 100, 'm']] }; },
  'turnover-personnel': v => ({ titre: 'Taux de rotation du personnel', valeur: v.effectif ? (v.departs + v.arrivees) / 2 / v.effectif * 100 : null, unite: 'p', lignes: [['Taux de départ seul', v.effectif ? v.departs / v.effectif * 100 : 0, 'p'], ["Variation de l'effectif", v.arrivees - v.departs, 'n']] }),
  'revpar-hotel': v => ({ titre: 'RevPAR', valeur: v.chambres ? v.vendues * v.prix / v.chambres : null, unite: 'm', lignes: [["Taux d'occupation", v.chambres ? v.vendues / v.chambres * 100 : 0, 'p'], ['Recette de la nuit', v.vendues * v.prix, 'm']] }),
  'cout-horaire-salarie': v => { const h = v.jours * v.heures * v.productif / 100; return { titre: "Coût d'une heure productive", valeur: h ? v.cout / h : null, unite: 'm', lignes: [['Heures productives par an', h, 'n'], ["Coût d'une heure de présence", v.jours * v.heures ? v.cout / (v.jours * v.heures) : 0, 'm']] }; },
  'penalites-retard-paiement': v => { const x = v.montant * v.taux / 100 * v.jours / 365; return { titre: 'Pénalités de retard', valeur: x, unite: 'm', lignes: [['Par jour de retard', v.montant * v.taux / 36500, 'm'], ['Total à réclamer, hors frais', v.montant + x, 'm']] }; },
  'devis-necessaires': v => { if (!v.moyen || !v.taux) return { titre: 'Indiquez un montant et un taux supérieurs à zéro', valeur: null, unite: 'n', lignes: [] }; const s = Math.ceil(v.objectif / v.moyen - 1e-9), d = Math.ceil(s / v.taux * 100 - 1e-9); return { titre: 'Devis à envoyer', valeur: d, unite: 'n', lignes: [['Devis à faire signer', s, 'n'], ['Devis par semaine, sur un mois', d * 12 / 52, 'n']] }; },
  'point-de-commande': v => ({ titre: 'Recommandez quand il reste', valeur: v.parjour * v.delai + v.securite, unite: 'n', lignes: [['Vendu pendant la livraison', v.parjour * v.delai, 'n'], ["Jours d'avance avec le stock de sécurité", v.parjour ? v.securite / v.parjour : 0, 'n']] }),
  'quantite-economique-commande': v => { if (!v.annuel || !v.commande || !v.stockage) return { titre: 'Toutes les valeurs doivent dépasser zéro', valeur: null, unite: 'n', lignes: [] }; const q = Math.sqrt(2 * v.annuel * v.commande / v.stockage); return { titre: 'Quantité à commander à chaque fois', valeur: q, unite: 'n', lignes: [['Commandes par an', v.annuel / q, 'n'], ['Coût annuel, commandes et stockage', v.annuel / q * v.commande + q / 2 * v.stockage, 'm']] }; },
  'chiffre-affaires-restaurant': v => { const j = v.places * v.rotation * v.ticket; return { titre: "Chiffre d'affaires par mois", valeur: j * v.jours, unite: 'm', lignes: [['Par jour ouvert', j, 'm'], ['Couverts par jour', v.places * v.rotation, 'n'], ["Un euro de plus par ticket rapporterait", v.places * v.rotation * v.jours, 'm']] }; },
  'taux-endettement': v => ({ titre: "Taux d'endettement", valeur: v.revenus ? (v.credits + v.projet) / v.revenus * 100 : null, unite: 'p', lignes: [['Total des mensualités', v.credits + v.projet, 'm'], ['Reste après crédits', v.revenus - v.credits - v.projet, 'm']] }),
  'renegociation-pret': v => {
    const n = Math.round(v.annees * 12), m = (t: number) => t === 0 ? v.restant / n : v.restant * t / 1200 / (1 - Math.pow(1 + t / 1200, -n)), e = m(v.actuel) - m(v.nouveau);
    return { titre: 'Gain total, frais déduits', valeur: e * n - v.frais, unite: 'm', lignes: [['Mensualité actuelle estimée', m(v.actuel), 'm'], ['Nouvelle mensualité', m(v.nouveau), 'm'], ...(e > 0 ? [['Mois pour rembourser les frais', Math.ceil(v.frais / e), 'n'] as [string, number, Unite]] : [])] };
  },
  'duree-pret': v => {
    const i = v.taux / 1200; if (v.mensualite <= v.montant * i || !v.mensualite) return { titre: 'Cette mensualité ne couvre pas les intérêts', valeur: null, unite: 'n', lignes: [] };
    const n = i === 0 ? v.montant / v.mensualite : -Math.log(1 - v.montant * i / v.mensualite) / Math.log(1 + i);
    return { titre: 'Durée du prêt, en mois', valeur: Math.ceil(n - 1e-9), unite: 'n', lignes: [['Soit, en années', n / 12, 'n'], ['Coût approximatif des intérêts', n * v.mensualite - v.montant, 'm']] };
  },
  'cout-assurance-emprunteur': v => { const a = v.capital * v.taux / 100 * v.quotite / 100; return { titre: "Coût total de l'assurance", valeur: a * v.annees, unite: 'm', lignes: [['Par mois', a / 12, 'm'], ['Part du capital emprunté', v.capital ? a * v.annees / v.capital * 100 : 0, 'p']] }; },
  'prorata-loyer': v => ({ titre: 'Loyer à payer', valeur: (v.loyer + v.charges) * Math.min(v.occupes, Number(v.mois)) / Number(v.mois), unite: 'm', lignes: [['Loyer par jour', (v.loyer + v.charges) / Number(v.mois), 'm'], ['Jours comptés', Math.min(v.occupes, Number(v.mois)), 'n']] }),
  'taux-annuel-mensuel': v => { const e = v.sens === 'annuel' ? (Math.pow(1 + v.taux / 100, 1 / 12) - 1) * 100 : (Math.pow(1 + v.taux / 100, 12) - 1) * 100; return { titre: v.sens === 'annuel' ? 'Taux mensuel équivalent' : 'Taux annuel équivalent', valeur: e, unite: 'p', lignes: [['Taux proportionnel, sans intérêts composés', v.sens === 'annuel' ? v.taux / 12 : v.taux * 12, 'p']] }; },
  'valeur-actuelle': v => { const x = v.futur / Math.pow(1 + v.taux / 100, v.annees); return { titre: "Valeur aujourd'hui", valeur: x, unite: 'm', lignes: [["Écart dû au temps", v.futur - x, 'm']] }; },
  'budget-50-30-20': v => ({ titre: 'Besoins : 50 %', valeur: v.revenu * .5, unite: 'm', lignes: [['Envies : 30 %', v.revenu * .3, 'm'], ['Épargne et dettes : 20 %', v.revenu * .2, 'm'], ['Écart entre vos besoins et les 50 %', v.besoins - v.revenu * .5, 'm']] }),
  'duree-epargne': v => {
    const i = v.taux / 1200; let x = v.capital, n = 0; while (x < v.objectif - 1e-6 && n < 1200) { x = x * (1 + i) + v.versement; n++; }
    if (n >= 1200) return { titre: "Objectif non atteint en 100 ans : augmentez le versement", valeur: null, unite: 'n', lignes: [] };
    return { titre: 'Nombre de mois nécessaires', valeur: n, unite: 'n', lignes: [['Soit, en années', n / 12, 'n'], ['Total versé de votre poche', v.capital + v.versement * n, 'm']] };
  },
  'cout-habitude': v => { const a = v.prix * v.fois * 52, n = v.annees * 12, i = v.rendement / 1200, p = a / 12; return { titre: 'Coût par an', valeur: a, unite: 'm', lignes: [['Coût sur toute la durée', a * v.annees, 'm'], ['Même somme placée chaque mois', i === 0 ? p * n : p * (Math.pow(1 + i, n) - 1) / i, 'm']] }; },
  'vitesse-moyenne': v => { const h = v.heures + v.minutes / 60; return { titre: 'Vitesse moyenne en km/h', valeur: h ? v.distance / h : null, unite: 'n', lignes: [['Durée en heures décimales', h, 'n'], ['Minutes par kilomètre', v.distance ? h * 60 / v.distance : 0, 'n']] }; },
  'rouleaux-papier-peint': v => { const l = Math.floor(v.longueur / (v.hauteur + v.raccord / 100 + .1) + 1e-9), t = Math.ceil(v.perimetre / (v.largeur / 100) - 1e-9); if (!l || !Number.isFinite(t)) return { titre: 'Un rouleau est trop court pour cette hauteur', valeur: null, unite: 'n', lignes: [] }; return { titre: 'Rouleaux à acheter', valeur: Math.ceil(t / l), unite: 'n', lignes: [['Bandes à poser', t, 'n'], ['Bandes par rouleau', l, 'n']] }; },
  'autonomie-batterie': v => { const u = v.capacite * v.rendement / 100; return { titre: 'Autonomie en heures', valeur: v.puissance ? u / v.puissance : null, unite: 'n', lignes: [['Énergie réellement disponible (Wh)', u, 'n'], ['Autonomie en minutes', v.puissance ? u / v.puissance * 60 : 0, 'n']] }; },
  'cout-recharge-voiture-electrique': v => { const e = v.capacite * Math.max(0, v.arrivee - v.depart) / 100, r = e / (1 - v.pertes / 100); return { titre: 'Coût de la recharge', valeur: r * v.prix, unite: 'm', lignes: [['Énergie facturée (kWh)', r, 'n'], ['Durée estimée en heures', v.puissance ? r / v.puissance : 0, 'n']] }; },
  'essence-ou-electrique': v => { const a = v.km / 100 * v.litres * v.carburant, b = v.km / 100 * v.kwh * v.electricite; return { titre: "Économie d'énergie par an en électrique", valeur: a - b, unite: 'm', lignes: [['Carburant par an', a, 'm'], ['Électricité par an', b, 'm'], ["Années pour amortir l'écart de prix", a > b ? v.surcout / (a - b) : 0, 'n']] }; },
  'moyenne-ponderee': v => { const k = [1, 2, 3, 4], c = k.reduce((t, i) => t + v['c' + i], 0), x = k.reduce((t, i) => t + v['n' + i] * v['c' + i], 0); return { titre: 'Moyenne pondérée', valeur: c ? x / c : null, unite: 'n', lignes: [['Total des points', x, 'n'], ['Total des coefficients', c, 'n']] }; },
  'note-necessaire': v => { const x = v.coef ? (v.visee * (v.total + v.coef) - v.actuelle * v.total) / v.coef : null; return { titre: x !== null && x > 20 ? 'Note requise : hors de portée sur 20' : 'Note à obtenir sur 20', valeur: x === null ? null : Math.max(0, x), unite: 'n', lignes: [['Moyenne si vous avez 20', v.total + v.coef ? (v.actuelle * v.total + 20 * v.coef) / (v.total + v.coef) : 0, 'n'], ['Moyenne si vous avez 10', v.total + v.coef ? (v.actuelle * v.total + 10 * v.coef) / (v.total + v.coef) : 0, 'n']] }; },
  'echelle-plan': v => v.sens === 'plan' ? { titre: 'Distance réelle en mètres', valeur: v.mesure * v.echelle / 100, unite: 'n', lignes: [['1 cm sur le plan représente, en mètres', v.echelle / 100, 'n']] } : { titre: 'Longueur sur le plan en centimètres', valeur: v.echelle ? v.mesure * 100 / v.echelle : null, unite: 'n', lignes: [['1 cm sur le plan représente, en mètres', v.echelle / 100, 'n']] },
  'calcul-pente': v => ({ titre: 'Pente', valeur: v.longueur ? v.hauteur / v.longueur * 100 : null, unite: 'p', lignes: [['Angle en degrés', Math.atan2(v.hauteur, v.longueur) * 180 / Math.PI, 'n'], ['Longueur de la surface inclinée (cm)', Math.hypot(v.hauteur, v.longueur), 'n']] }),
  'calcul-escalier': v => { const n = v.marche ? Math.max(1, Math.round(v.hauteur / v.marche)) : 0; if (!n) return { titre: 'Indiquez une hauteur de marche', valeur: null, unite: 'n', lignes: [] }; const h = v.hauteur / n, g = 63 - 2 * h; return { titre: 'Nombre de hauteurs à monter', valeur: n, unite: 'n', lignes: [['Hauteur exacte de chaque marche (cm)', h, 'n'], ['Giron conseillé (cm)', g, 'n'], ['Longueur au sol (cm)', g * (n - 1), 'n']] }; },
  'consommation-carburant': v => { const x = v.km ? v.litres / v.km * 100 : null; return { titre: 'Litres pour 100 km', valeur: x, unite: 'n', lignes: x === null ? [] : [['Coût pour 100 km', x * v.prix, 'm'], ['Kilomètres par litre', v.litres ? v.km / v.litres : 0, 'n']] }; },
  'volume-piscine': v => { const s = v.forme === 'ronde' ? Math.PI * v.longueur * v.longueur / 4 : v.longueur * v.largeur, x = s * (v.mini + v.maxi) / 2; return { titre: 'Volume en mètres cubes', valeur: x, unite: 'n', lignes: [['Volume en litres', x * 1000, 'n'], ["Surface de l'eau (m²)", s, 'n'], ['Coût du remplissage', x * v.prix, 'm']] }; },
  'volume-terreau': v => { const x = v.longueur * v.largeur * v.hauteur / 1000 * v.nombre; return { titre: 'Terreau nécessaire en litres', valeur: x, unite: 'n', lignes: [['Sacs à acheter', v.sac ? Math.ceil(x / v.sac - 1e-9) : 0, 'n'], ['Litres par bac', v.nombre ? x / v.nombre : 0, 'n']] }; },
  'poids-fichier-video': v => { const x = v.debit * v.minutes * 60 / 8; return { titre: 'Poids du fichier en Go', valeur: x / 1000, unite: 'n', lignes: [['Poids en Mo', x, 'n'], ['Minutes de vidéo par 100 Go', v.debit ? 100000 / (v.debit * 60 / 8) : 0, 'n']] }; },
  'duree-discours': v => ({ titre: 'Durée en minutes', valeur: v.debit ? v.mots / v.debit : null, unite: 'n', lignes: [['Durée en secondes', v.debit ? v.mots / v.debit * 60 : 0, 'n'], ['Mots pour une minute', v.debit, 'n']] }),
  // Lot automatique du 13 décembre 2026 : F23575, A14686, F32963, F21746, F23267
  'impot-societes-france': v => {
    const reduit = v.eligible === 'oui' ? Math.min(v.benefice, 42500) : 0, is = reduit * .15 + (v.benefice - reduit) * .25;
    return { titre: 'Impôt sur les sociétés', valeur: is, unite: 'm', lignes: [['Bénéfice après impôt', v.benefice - is, 'm'], ['Part du bénéfice taxée à 15 %', reduit, 'm'], ['Part du bénéfice taxée à 25 %', v.benefice - reduit, 'm'], ["Taux moyen d'imposition", v.benefice ? is / v.benefice * 100 : 0, 'p']] };
  },
  'frais-kilometriques-france': v => {
    const [a, b, c, d] = ({ '3': [.529, .316, 1065, .37], '4': [.606, .34, 1330, .407], '5': [.636, .357, 1395, .427], '6': [.665, .374, 1457, .447], '7': [.697, .394, 1515, .47] } as Record<string, number[]>)[v.cv];
    const base = v.km <= 5000 ? v.km * a : v.km <= 20000 ? v.km * b + c : v.km * d, total = base * (v.electrique === 'oui' ? 1.2 : 1);
    return { titre: 'Frais kilométriques', valeur: total, unite: 'm', lignes: [['Montant moyen par kilomètre', v.km ? total / v.km : 0, 'm'], ['Dont majoration véhicule électrique', total - base, 'm']] };
  },
  'dividendes-nets-france': v => {
    const pfu = v.brut * .314, sociaux = v.brut * .186, bareme = sociaux + v.brut * .6 * Number(v.tranche) / 100;
    return { titre: 'Dividendes nets avec le prélèvement unique', valeur: v.brut - pfu, unite: 'm', lignes: [['Prélèvement forfaitaire unique (31,4 %)', pfu, 'm'], ['Dont prélèvements sociaux (18,6 %)', sociaux, 'm'], ["Dividendes nets avec l'option pour le barème", v.brut - bareme, 'm'], ["Gain avec le barème (négatif : perte)", pfu - bareme, 'm']] };
  },
  'franchise-tva-france': v => {
    const [seuil, majore] = v.activite === 'vente' ? [85000, 93500] : [37500, 41250], annuel = v.ca * 365 / v.jours;
    return { titre: "Chiffre d'affaires ramené à l'année", valeur: annuel, unite: 'm', lignes: [['Seuil de base', seuil, 'm'], ['Marge sous le seuil de base (négatif : dépassé)', seuil - annuel, 'm'], ['Seuil majoré', majore, 'm'], ['Encore facturable avant le seuil majoré (négatif : dépassé)', majore - v.ca, 'm']] };
  },
  'micro-entreprise-ou-reel-france': v => {
    const abattement = Math.min(v.ca, Math.max(305, v.ca * Number(v.activite) / 100)), micro = v.ca - abattement, reel = v.ca - v.charges;
    return { titre: 'Bénéfice imposable en micro-entreprise', valeur: micro, unite: 'm', lignes: [['Abattement forfaitaire', abattement, 'm'], ['Bénéfice imposable au réel (négatif : déficit)', reel, 'm'], ["Base imposable en moins au réel (négatif : en plus)", micro - reel, 'm'], ['Charges à partir desquelles le réel réduit la base', abattement, 'm']] };
  }
};
calculs['tva-suisse'] = calculs['tva-belgique'] = calculs['tva-france'];
