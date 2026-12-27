// Calculs purs, testés par fabrique/tester.mjs (Node) et utilisés tels quels dans le navigateur.
// Retour : { titre, valeur, unite, lignes:[[libellé, valeur, unité]], phrase? }   unités : m = monnaie, p = %, n = nombre
// d = date (jours depuis 1970), hm = minutes affichées en heures, ms = secondes affichées en minutes, t = texte
export type Unite = "m" | "p" | "n" | "d" | "hm" | "ms" | "t";
export type Resultat = { titre: string; valeur: number | string | null; unite: Unite; lignes: [string, number | string, Unite][] };
// Les champs numériques arrivent en number, les listes en string : voir src/calculateurs/catalogue.ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Valeurs = Record<string, any>;

type Saisie = { d: number | string; u?: string; o?: unknown };
const iso = (j: number) => new Date(j * 864e5).toISOString().slice(0, 10);
export const enJour = (s: string) => Date.parse(s + "T00:00:00Z") / 864e5;
/** Valeur affichée au départ. « auj » est la date du visiteur, « auj+30 » la même plus 30 jours. */
export const depart = (c: Saisie, auj: string): string => {
  const x = String(c.d);
  if (c.u !== "date" || !x.startsWith("auj")) return x;
  return auj ? iso(enJour(auj) + Number(x.slice(3) || 0)) : "";
};
/** Texte saisi vers la valeur attendue par le calcul. */
export const lire = (c: Saisie, brut: string): unknown => {
  if (c.o || c.u === "texte") return brut;
  if (c.u === "date") return enJour(brut);
  if (c.u === "heure") return Number(brut.slice(0, 2)) * 60 + Number(brut.slice(3, 5));
  if (c.u === "liste") return brut.replace(/,\s+/g, " ").trim().split(/[;\s]+/).filter(Boolean).map((x) => Number(x.replace(",", ".")));
  return Number(brut);
};
const pgcd = (a: number, b: number): number => (b ? pgcd(b, a % b) : Math.abs(a));
const fr = (x: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 4 }).format(x);
const JOURS = ["jeudi", "vendredi", "samedi", "dimanche", "lundi", "mardi", "mercredi"];
const jourSemaine = (j: number) => JOURS[((j % 7) + 7) % 7];
const partsDate = (j: number) => { const x = new Date(j * 864e5); return [x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()]; };
/** Jours fériés légaux en France, cas général (Service-Public F2405). */
export const feriesFrance = (an: number) => {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), k = h + l - 7 * m + 114;
  const paques = Date.UTC(an, Math.floor(k / 31) - 1, (k % 31) + 1) / 864e5;
  return [...["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].map((x) => enJour(`${an}-${x}`)), paques + 1, paques + 39, paques + 50];
};
const ageExact = (n: number, j: number) => {
  const [a, m, q] = partsDate(n), [A, M, Q] = partsDate(j);
  let mois = (A - a) * 12 + M - m; if (Q < q) mois--;
  const ref = new Date(Date.UTC(a, m + mois, 1)), fin = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + 1, 0)).getUTCDate();
  return { ans: Math.floor(mois / 12), mois: mois % 12, jours: j - Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), Math.min(q, fin)) / 864e5 };
};
const tranches = (x: number, t: [number, number][]) => { let bas = 0, r = 0; for (const [haut, taux] of t) { if (x > bas) r += (Math.min(x, haut) - bas) * taux / 100; bas = haut; } return r; };


const sig = (x: number) => new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 7 }).format(x);
type Table = Record<string, [string, number]>;
/** Conversion exacte : chaque unité est exprimée dans l'unité de base (kg, m, L ou m²). */
const convertir = (v: Valeurs, T: Table, cible?: string): Resultat => {
  const base = v.valeur * T[v.de][1], vers = cible ?? v.vers;
  return { titre: `En ${T[vers][0]}`, valeur: sig(base / T[vers][1]), unite: 't', lignes: Object.keys(T).filter(k => k !== vers).map(k => [T[k][0].charAt(0).toUpperCase() + T[k][0].slice(1), sig(base / T[k][1]), 't'] as [string, string, Unite]) };
};
const POIDS: Table = { g: ['grammes', 0.001], kg: ['kilogrammes', 1], t: ['tonnes', 1000], oz: ['onces', 0.028349523125], lb: ['livres', 0.45359237], st: ['stones', 6.35029318] };
const LONGUEUR: Table = { mm: ['millimètres', 0.001], cm: ['centimètres', 0.01], m: ['mètres', 1], km: ['kilomètres', 1000], in: ['pouces', 0.0254], ft: ['pieds', 0.3048], yd: ['yards', 0.9144], mi: ['miles', 1609.344], nm: ['milles marins', 1852] };
const VOLUME: Table = { ml: ['millilitres', 0.001], cl: ['centilitres', 0.01], l: ['litres', 1], tsp: ['cuillères à café US', 0.00492892159375], tbsp: ['cuillères à soupe US', 0.01478676478125], floz: ['onces liquides US', 0.0295735295625], cup: ['tasses US', 0.2365882365], tm: ['tasses métriques (250 mL)', 0.25], pt: ['pintes US', 0.473176473], gal: ['gallons US', 3.785411784], galuk: ['gallons impériaux', 4.54609] };
const SURFACE: Table = { cm2: ['centimètres carrés', 0.0001], m2: ['mètres carrés', 1], a: ['ares', 100], ha: ['hectares', 10000], km2: ['kilomètres carrés', 1000000], ft2: ['pieds carrés', 0.09290304], yd2: ['yards carrés', 0.83612736], ac: ['acres', 4046.8564224] };
const PRESSION: Table = { pa: ['pascals', 1], kpa: ['kilopascals', 1000], mbar: ['millibars', 100], bar: ['bars', 100000], psi: ['psi (livres par pouce carré)', 6894.757293168361], atm: ['atmosphères', 101325], mmhg: ['millimètres de mercure', 101325 / 760] };
const PUISSANCE: Table = { w: ['watts', 1], kw: ['kilowatts', 1000], mw: ['mégawatts', 1e6], cv: ['chevaux-vapeur (ch, 735,499 W)', 75 * 9.80665], hp: ['horsepower mécaniques (hp, 745,7 W)', 550 * 0.3048 * 0.45359237 * 9.80665], btuh: ['BTU par heure', 1055.05585262 / 3600] };
const ENERGIE: Table = { j: ['joules', 1], kj: ['kilojoules', 1000], mj: ['mégajoules', 1e6], wh: ['wattheures', 3600], kwh: ['kilowattheures', 3.6e6], cal: ['calories', 4.184], kcal: ['kilocalories', 4184], btu: ['BTU', 1055.05585262] };
const VITESSE: Table = { kmh: ['kilomètres par heure', 1 / 3.6], ms: ['mètres par seconde', 1], mph: ['miles par heure', 0.44704], kn: ['nœuds', 1852 / 3600], fts: ['pieds par seconde', 0.3048] };
const OCTETS: Table = { bit: ['bits', 0.125], o: ['octets', 1], ko: ['kilooctets (1 000 octets)', 1e3], mo: ['mégaoctets (10^6 octets)', 1e6], go: ['gigaoctets (10^9 octets)', 1e9], to: ['téraoctets (10^12 octets)', 1e12], kio: ['kibioctets (1 024 octets)', 1024], mio: ['mébioctets (1 024² octets)', 1024 ** 2], gio: ['gibioctets (1 024³ octets)', 1024 ** 3], tio: ['tébioctets (1 024⁴ octets)', 1024 ** 4] };
const ANGLES: Table = { deg: ['degrés', 1], rad: ['radians', 180 / Math.PI], gon: ['grades', 0.9], tr: ['tours', 360], min: ["minutes d'arc", 1 / 60], sec: ["secondes d'arc", 1 / 3600] };
const ROMAINS: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const enRomain = (n: number) => ROMAINS.reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
const sous100 = (n: number, fin: boolean): string => {
  if (n < 17) return MOTS[n];
  if (n < 20) return 'dix-' + MOTS[n - 10];
  if (n < 70) { const u = n % 10, t = DIZAINES[Math.floor(n / 10)]; return u === 0 ? t : u === 1 ? `${t} et un` : `${t}-${MOTS[u]}`; }
  if (n < 80) return n === 71 ? 'soixante et onze' : 'soixante-' + sous100(n - 60, false);
  return n === 80 ? (fin ? 'quatre-vingts' : 'quatre-vingt') : 'quatre-vingt-' + sous100(n - 80, false);
};
const sous1000 = (n: number, fin: boolean): string => {
  const c = Math.floor(n / 100), r = n % 100, p: string[] = [];
  if (c > 0) p.push(c === 1 ? 'cent' : MOTS[c] + ' cent' + (r === 0 && fin ? 's' : ''));
  if (r > 0) p.push(sous100(r, fin));
  return p.join(' ');
};
/** Entier de 0 à 999 999 999 en toutes lettres, orthographe traditionnelle (trait d'union sous cent). */
const enLettres = (n: number): string => {
  if (n === 0) return 'zéro';
  const m = Math.floor(n / 1e6), k = Math.floor((n % 1e6) / 1000), r = n % 1000, p: string[] = [];
  if (m > 0) p.push(sous1000(m, true) + ' million' + (m > 1 ? 's' : ''));
  if (k > 0) p.push(k === 1 ? 'mille' : sous1000(k, false) + ' mille');
  if (r > 0) p.push(sous1000(r, true));
  return p.join(' ');
};
/** Dimanche de Pâques (calendrier grégorien), en jours depuis 1970 : méthode de Meeus, Jones et Butcher. */
const paques = (an: number) => {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(an, mois - 1, jour) / 864e5;
};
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
  'indemnites-journalieres-maladie-france': v => {
    const base = Math.min(v.salaire, 2656.29) * 3 / 91.25;
    const ij = Math.min(Math.floor(base * 50) / 100, 42.97);
    const payes = Math.max(0, v.jours - (v.carence === 'non' ? 0 : 3));
    return { titre: 'Indemnité brute par jour', valeur: ij, unite: 'm', lignes: [['Salaire journalier de base', base, 'm'], ['Jours indemnisés', payes, 'n'], ['Total brut versé', ij * payes, 'm']] };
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
  'pecule-vacances-ouvrier-belgique': v => {
    const base = v.remuneration * 1.08 + v.fictif, brut = base * 0.1538, double = base * 0.068 * 0.1307, solidarite = brut * 0.01;
    const imposable = brut - double - solidarite, precompte = imposable * (imposable <= 1740 ? 0.1716 : 0.2322);
    return { titre: 'Pécule de vacances net', valeur: imposable - precompte, unite: 'm', lignes: [['Base de calcul (108 % + salaire fictif)', base, 'm'], ['Pécule brut (15,38 %)', brut, 'm'], ['Retenue sur le double pécule', double, 'm'], ['Retenue de solidarité (1 %)', solidarite, 'm'], ['Pécule imposable', imposable, 'm'], ['Précompte professionnel', precompte, 'm']] };
  },
  'preavis-licenciement-belgique': v => {
    const debut = v.contrat, fin = v.preavis;
    if (debut < enJour('2014-01-01')) return { titre: 'Contrat commencé avant 2014 : régime différent, non traité ici', valeur: null, unite: 'n', lignes: [] };
    if (fin <= debut) return { titre: 'Le préavis doit commencer après le début du contrat', valeur: null, unite: 'n', lignes: [] };
    const g = ageExact(debut, fin), mois = g.ans * 12 + g.mois, nouveau = debut >= enJour('2026-08-01'), plafonne = debut >= enJour('2026-06-01');
    const T: [number, number][] = [[0, 1], [3, nouveau ? 1 : 3], [4, nouveau ? 1 : 4], [5, nouveau ? 1 : 5], [6, 6], [9, 7], [12, 8], [15, 9], [18, 10], [21, 11], [24, 12], [36, 13], [48, 15], [60, 18], [72, 21], [84, 24], [96, 27], [108, 30], [120, 33], [132, 36], [144, 39], [156, 42], [168, 45], [180, 48], [192, 51], [204, plafonne ? 52 : 54], [216, plafonne ? 52 : 57], [228, plafonne ? 52 : 60], [240, plafonne ? 52 : 62], [252, plafonne ? 52 : 63], [264, plafonne ? 52 : 64], [276, plafonne ? 52 : 65]];
    if (!plafonne && mois >= 288) return { titre: "Plus de 23 ans d'ancienneté : tableau non repris ici, voir la page officielle", valeur: null, unite: 'n', lignes: [] };
    let sem = 1; for (const [m, s] of T) if (mois >= m) sem = s;
    return { titre: 'Préavis à respecter par l\'employeur, en semaines', valeur: sem, unite: 'n', lignes: [['Ancienneté retenue', `${g.ans} an${g.ans > 1 ? 's' : ''} et ${g.mois} mois`, 't'], ['Tableau appliqué', nouveau ? 'Contrat commencé à partir du 1er août 2026' : plafonne ? 'Contrat commencé du 1er juin au 31 juillet 2026' : 'Contrat commencé avant le 1er juin 2026', 't']] };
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
  'salaire-brut-net-suisse': v => {
    const mois = Number(v.mois), brut = v.brut * mois, retraite = v.age === 'retraite';
    const avs = Math.max(0, brut - (retraite ? 16800 : 0)) * 0.053, ac = retraite ? 0 : Math.min(brut, 148200) * 0.011;
    const lpp = brut * v.lpp / 100, autres = brut * v.autres / 100, retenues = avs + ac + lpp + autres, net = brut - retenues;
    return { titre: 'Salaire net par mois (avant impôt)', valeur: net / mois, unite: 'm', lignes: [['Salaire brut annuel', brut, 'm'], ['AVS, AI et APG (5,3 %)', avs, 'm'], ['Assurance-chômage (1,1 %)', ac, 'm'], ['LPP et autres retenues saisies', lpp + autres, 'm'], ['Salaire net annuel', net, 'm'], ['Part des retenues dans le brut', brut ? retenues / brut * 100 : 0, 'p']] };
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
  },
  'excedent-brut-exploitation': v => {
    const va = v.ca - v.achats - v.externes, x = va + v.subventions - v.taxes - v.personnel;
    return { titre: "Excédent brut d'exploitation", valeur: x, unite: 'm', lignes: [['Valeur ajoutée', va, 'm'], ["EBE en part du chiffre d'affaires", v.ca ? x / v.ca * 100 : 0, 'p']] };
  },
  'fonds-de-roulement': v => {
    const x = v.capitaux + v.dettes - v.immobilisations;
    return { titre: 'Fonds de roulement', valeur: x, unite: 'm', lignes: [['Capitaux permanents', v.capitaux + v.dettes, 'm'], ['Trésorerie nette, après le besoin (négatif : découvert)', x - v.bfr, 'm']] };
  },
  'capacite-autofinancement': v => {
    const x = v.resultat + v.dotations - v.reprises + v.vnc - v.cessions;
    return { titre: "Capacité d'autofinancement", valeur: x, unite: 'm', lignes: [['Après dividendes : autofinancement', x - v.dividendes, 'm'], ['Années pour rembourser les dettes', x > 0 ? v.dettes / x : 0, 'n']] };
  },
  'echeance-facture': v => {
    const fin = (j: number) => { const [a, m] = partsDate(j); return Date.UTC(a, m + 1, 0) / 864e5; }, j = Math.round(v.jours);
    const x = v.mode === 'net' ? v.date + j : v.mode === 'apres' ? fin(v.date + j) : fin(v.date) + j;
    return { titre: "Date d'échéance", valeur: x, unite: 'd', lignes: [['Jours entre la facture et le paiement', x - v.date, 'n']] };
  },
  'salaire-brut-net-france': v => {
    const b = v.brut, P = 4005, csg = b * 0.9825, t1 = Math.min(b, P), t2 = Math.max(0, b - P);
    const ret = b * 0.004 + t1 * 0.069, comp = t1 * 0.0401 + t2 * 0.0972 + (t2 > 0 ? b * 0.0014 : 0), apec = v.statut === 'cadre' ? b * 0.00024 : 0;
    const net = b - ret - comp - csg * 0.097 - apec;
    return { titre: 'Salaire net avant impôt', valeur: net, unite: 'm', lignes: [['Retraite de base', ret, 'm'], ['Retraite complémentaire', comp, 'm'], ['CSG et CRDS', csg * 0.097, 'm'], ['Part du brut retenue', (b - net) / b * 100, 'p'], ['Net imposable', net + csg * 0.029, 'm'], ['Net avant impôt sur 12 mois', net * 12, 'm']] };
  },
  'calcul-heures-travail': v => {
    const d = Math.max(0, ((v.fin - v.debut + 1440) % 1440) - v.pause);
    return { titre: 'Temps de travail par jour', valeur: d, unite: 'hm', lignes: [['Total sur la période', d * v.jours, 'hm'], ['Total en heures décimales', d * v.jours / 60, 'n'], ['Brut correspondant', d * v.jours / 60 * v.taux, 'm']] };
  },
  'heures-minutes-decimales': v => {
    const m = v.sens === 'decimal' ? v.heures * 60 : v.heures * 60 + v.minutes;
    return v.sens === 'decimal' ? { titre: 'En heures et minutes', valeur: m, unite: 'hm', lignes: [['Total en minutes', m, 'n']] } : { titre: 'En heures décimales', valeur: m / 60, unite: 'n', lignes: [['Total en minutes', m, 'n'], ['Soit', m, 'hm']] };
  },
  'jours-fractionnement-france': v => {
    const hors = Math.max(0, Math.min(24, v.acquis) - v.pris), x = v.pris < 12 || hors < 3 ? 0 : hors < 6 ? 1 : 2;
    return { titre: 'Jours de congé supplémentaires', valeur: x, unite: 'n', lignes: [['Jours du congé principal pris hors période', hors, 'n'], ['Jours manquants pour en obtenir deux', Math.max(0, 6 - hors), 'n']] };
  },
  'conge-maternite-france': v => {
    const [a, b] = ({ un: [6, 10], trois: [8, 18], jumeaux: [12, 22], triples: [24, 22] } as Record<string, number[]>)[v.cas];
    return { titre: 'Début du congé', valeur: v.date - a * 7, unite: 'd', lignes: [['Dernier jour du congé', v.date + b * 7 - 1, 'd'], ["Semaines avant l'accouchement", a, 'n'], ["Semaines après l'accouchement", b, 'n'], ['Durée totale en semaines', a + b, 'n']] };
  },
  'revision-loyer-irl-france': v => {
    const x = Math.round(v.loyer * v.nouveau / v.ancien * 100) / 100;
    return { titre: 'Nouveau loyer', valeur: x, unite: 'm', lignes: [['Hausse par mois', x - v.loyer, 'm'], ['Hausse par an', (x - v.loyer) * 12, 'm'], ['Variation', (v.nouveau / v.ancien - 1) * 100, 'p']] };
  },
  'plus-value-immobiliere-france': v => {
    const a = Math.floor(v.annees), achat = v.achat * (1 + (v.frais === 'forfait' ? 0.075 : 0) + (v.travaux === 'forfait' && a > 5 ? 0.15 : 0)), pv = Math.max(0, v.vente - achat);
    const ir = a < 6 ? 0 : a < 22 ? 6 * (a - 5) : 100, ps = a < 6 ? 0 : a < 22 ? 1.65 * (a - 5) : a < 30 ? 28 + 9 * (a - 22) : 100;
    const bi = pv * (1 - ir / 100), bs = pv * (1 - ps / 100);
    return { titre: 'Impôt et prélèvements', valeur: bi * 0.19 + bs * 0.172, unite: 'm', lignes: [['Plus-value avant abattement', pv, 'm'], ["Abattement pour l'impôt", ir, 'p'], ['Impôt sur le revenu (19 %)', bi * 0.19, 'm'], ['Abattement pour les prélèvements sociaux', ps, 'p'], ['Prélèvements sociaux (17,2 %)', bs * 0.172, 'm'], ["Base de l'impôt (au-delà de 50 000 €, taxe en plus)", bi, 'm']] };
  },
  'droits-succession-france': v => {
    const enfant = v.lien === 'direct', ab = enfant ? 100000 : 15932, base = Math.max(0, v.part - Math.max(0, ab - v.utilise));
    const x = tranches(base, enfant ? [[8072, 5], [12109, 10], [15932, 15], [552324, 20], [902838, 30], [1805677, 40], [Infinity, 45]] : [[24430, 35], [Infinity, 45]]);
    return { titre: 'Droits à payer', valeur: x, unite: 'm', lignes: [['Abattement restant', Math.max(0, ab - v.utilise), 'm'], ['Part taxable', base, 'm'], ['Part reçue après les droits', v.part - x, 'm'], ['Taux réel', v.part ? x / v.part * 100 : 0, 'p']] };
  },
  'usufruit-nue-propriete-france': v => {
    const i = [21, 31, 41, 51, 61, 71, 81, 91].findIndex(x => v.age < x), u = i < 0 ? 10 : 90 - 10 * i;
    return { titre: "Valeur de l'usufruit", valeur: v.valeur * u / 100, unite: 'm', lignes: [['Part en usufruit', u, 'p'], ['Valeur de la nue-propriété', v.valeur * (100 - u) / 100, 'm'], ['Part en nue-propriété', 100 - u, 'p']] };
  },
  'bonus-malus-assurance-france': v => {
    let c = Math.round(v.coef * 100); const avant = c;
    if (!v.total && !v.partiel) c = Math.max(50, Math.floor(c * 95 / 100));
    for (let i = 0; i < Math.round(v.total); i++) c = Math.min(350, Math.floor(c * 125 / 100));
    for (let i = 0; i < Math.round(v.partiel); i++) c = Math.min(350, Math.floor(c * 1125 / 1000));
    let n = 0; for (let x = c; x > 50; n++) { x = Math.max(50, Math.floor(x * 95 / 100)); if (n === 1 && x > 100) x = 100; }
    return { titre: 'Nouveau coefficient', valeur: c / 100, unite: 'n', lignes: [['Nouvelle prime', v.prime * c / 100, 'm'], ["Écart avec l'année précédente", v.prime * (c - avant) / 100, 'm'], ['Années sans accident avant le coefficient 0,50', n, 'n']] };
  },
  'jours-entre-deux-dates': v => {
    const a = Math.min(v.debut, v.fin), b = Math.max(v.debut, v.fin), x = b - a, g = ageExact(a, b);
    return { titre: "Jours d'écart", valeur: x, unite: 'n', lignes: [['En comptant le premier et le dernier jour', x + 1, 'n'], ['Soit', `${Math.floor(x / 7)} sem. et ${x % 7} j`, 't'], ['En années, mois et jours', `${g.ans} an${g.ans > 1 ? 's' : ''}, ${g.mois} mois, ${g.jours} j`, 't'], ['Premier jour', jourSemaine(a), 't'], ['Dernier jour', jourSemaine(b), 't']] };
  },
  'ajouter-jours-date': v => {
    const s = v.sens === 'moins' ? -1 : 1, q = Math.round(v.nombre); let x = v.date;
    if (v.unite === 'mois') { const [a, m, j] = partsDate(v.date), t = new Date(Date.UTC(a, m + s * q, 1)), f = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); x = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(j, f)) / 864e5; }
    else x += s * q * (v.unite === 'semaines' ? 7 : 1);
    return { titre: 'Date obtenue', valeur: x, unite: 'd', lignes: [["Jours d'écart", Math.abs(x - v.date), 'n'], ['Jour de la semaine de départ', jourSemaine(v.date), 't']] };
  },
  'jours-ouvres-france': v => {
    const a = Math.min(v.debut, v.fin), b = Math.max(v.debut, v.fin); let ouvres = 0, ouvrables = 0, feries = 0;
    if (b - a > 36600) return { titre: 'Choisissez une période de moins de cent ans', valeur: null, unite: 'n', lignes: [] };
    const annees: Record<number, number[]> = {};
    for (let j = a; j <= b; j++) {
      const an = partsDate(j)[0], d = jourSemaine(j), f = (annees[an] ??= feriesFrance(an)).includes(j);
      if (f) feries++; else if (d !== 'dimanche') { ouvrables++; if (d !== 'samedi') ouvres++; }
    }
    return { titre: 'Jours ouvrés', valeur: ouvres, unite: 'n', lignes: [['Jours ouvrables (samedi compris)', ouvrables, 'n'], ['Jours fériés dans la période', feries, 'n'], ['Jours calendaires', b - a + 1, 'n'], ['Heures à 7 h par jour', ouvres * 7, 'n']] };
  },
  'calcul-age': v => {
    if (v.date < v.naissance) return { titre: 'Âge', valeur: null, unite: 't', lignes: [] };
    const g = ageExact(v.naissance, v.date), [, m, q] = partsDate(v.naissance), an = partsDate(v.date)[0];
    let p = Date.UTC(an, m, q) / 864e5; if (p <= v.date) p = Date.UTC(an + 1, m, q) / 864e5;
    return { titre: 'Âge', valeur: `${g.ans} ans`, unite: 't', lignes: [['Âge exact', `${g.ans} ans, ${g.mois} mois, ${g.jours} j`, 't'], ['Jours vécus', v.date - v.naissance, 'n'], ['Jour de naissance', jourSemaine(v.naissance), 't'], ["Jours avant l'anniversaire", p - v.date, 'n']] };
  },
  'numero-semaine': v => {
    const s = (j: number) => { const t = j + 3 - (((j + 3) % 7) + 7) % 7, an = partsDate(t)[0]; return [Math.floor((t - Date.UTC(an, 0, 1) / 864e5) / 7) + 1, an]; };
    const [x, an] = s(v.date), lundi = v.date - (((v.date + 3) % 7) + 7) % 7;
    return { titre: 'Numéro de semaine', valeur: x, unite: 'n', lignes: [['Année de cette semaine', String(an), 't'], ['Lundi', lundi, 'd'], ['Dimanche', lundi + 6, 'd'], ["Semaines dans l'année", s(Date.UTC(an, 11, 28) / 864e5)[0], 'n']] };
  },
  'heure-de-coucher': v => {
    const h = (n: number) => (v.reveil - n * v.cycle - v.endormir + 2880) % 1440;
    return { titre: 'Se coucher pour 5 cycles', valeur: h(5), unite: 'hm', lignes: [['Pour 6 cycles', h(6), 'hm'], ['Pour 4 cycles', h(4), 'hm'], ['Sommeil avec 5 cycles', 5 * v.cycle, 'hm']] };
  },
  'imc': v => {
    const t = (v.taille / 100) ** 2, x = v.poids / t;
    return { titre: 'Indice de masse corporelle', valeur: x, unite: 'n', lignes: [["Repère de l'OMS (adulte)", x >= 30 ? 'Obésité' : x >= 25 ? 'Surpoids' : 'Sous le seuil de surpoids', 't'], ['Poids en kg pour un IMC de 25', 25 * t, 'n'], ['Poids en kg pour un IMC de 30', 30 * t, 'n']] };
  },
  'calories-par-jour': v => {
    const b = 10 * v.poids + 6.25 * v.taille - 5 * v.age + (v.sexe === 'homme' ? 5 : -161), x = b * Number(v.activite);
    return { titre: 'Calories par jour', valeur: Math.round(x), unite: 'n', lignes: [['Métabolisme de base en kcal', Math.round(b), 'n'], ["Part de l'activité en kcal", Math.round(x - b), 'n'], ['En kilojoules', Math.round(x * 4.184), 'n']] };
  },
  'date-accouchement': v => ({ titre: 'Date présumée en France (41 SA)', valeur: v.regles + 287, unite: 'd', lignes: [['Repère de 40 semaines, utilisé au Québec', v.regles + 280, 'd'], ['Échographie de datation : à partir du', v.regles + 77, 'd'], ["Échographie de datation : jusqu'au", v.regles + 97, 'd']] }),
  'semaines-grossesse': v => {
    const j = v.date - v.regles; if (j < 0 || j > 310) return { titre: "Semaines d'aménorrhée", valeur: null, unite: 't', lignes: [] };
    return { titre: "Semaines d'aménorrhée", valeur: `${Math.floor(j / 7)} SA + ${j % 7} j`, unite: 't', lignes: [['Semaines de grossesse', j < 14 ? '—' : `${Math.floor((j - 14) / 7)} SG + ${(j - 14) % 7} j`, 't'], ['Date présumée en France (41 SA)', v.regles + 287, 'd'], ['Jours avant cette date', v.regles + 287 - v.date, 'n']] };
  },
  'frequence-cardiaque-maximale': v => {
    const m = 220 - v.age, z = (p: number) => Math.round(v.repos + (m - v.repos) * p);
    return { titre: 'Fréquence maximale estimée', valeur: m, unite: 'n', lignes: [['Endurance, de 60 à 70 %', `${z(.6)} à ${z(.7)}`, 't'], ['Rythme soutenu, de 70 à 80 %', `${z(.7)} à ${z(.8)}`, 't'], ['Effort intense, de 80 à 90 %', `${z(.8)} à ${z(.9)}`, 't']] };
  },
  'calcul-vma': v => {
    const x = v.test === 'six' ? v.distance / 100 : (v.distance - 504.9) / 44.73 / 3.5, a = (p: number) => 3600 / (x * p);
    return { titre: 'VMA estimée en km/h', valeur: x, unite: 'n', lignes: [['Allure au km à 100 %', a(1), 'ms'], ['Allure au km à 85 %', a(.85), 'ms'], ['Allure au km à 70 %', a(.7), 'ms'], ['Distance en 30 s à 100 % (mètres)', x * 1000 / 120, 'n']] };
  },
  'temps-course-prevu': v => {
    const t = v.heures * 3600 + v.minutes * 60 + v.secondes, x = t * Math.pow(v.vise / v.couru, 1.06);
    return { titre: 'Temps prévu', valeur: x, unite: 'ms', lignes: [['Allure prévue au km', x / v.vise, 'ms'], ['Allure de la course de référence', t / v.couru, 'ms'], ['Vitesse prévue en km/h', t ? v.vise / x * 3600 : 0, 'n']] };
  },
  'convertir-allure-vitesse': v => {
    const s = v.sens === 'vitesse' ? 3600 / v.vitesse : v.minutes * 60 + v.secondes, k = 3600 / s;
    return { titre: v.sens === 'vitesse' ? 'Allure au kilomètre' : 'Vitesse en km/h', valeur: v.sens === 'vitesse' ? s : k, unite: v.sens === 'vitesse' ? 'ms' : 'n', lignes: [['Temps sur 5 km', s * 5, 'ms'], ['Temps sur 10 km', s * 10, 'ms'], ['Temps sur semi-marathon', s * 21.0975, 'ms'], ['Temps sur marathon', s * 42.195, 'ms']] };
  },
  'surface-m2': v => {
    const x = v.forme === 'triangle' ? v.a * v.b / 2 : v.forme === 'rond' ? Math.PI * v.a ** 2 / 4 : v.forme === 'trapeze' ? (v.a + v.b) / 2 * v.c : v.a * v.b;
    return { titre: 'Surface en m²', valeur: x * v.nombre, unite: 'n', lignes: [['Surface d\'une pièce', x, 'n'], ['Avec 10 % de marge', x * v.nombre * 1.1, 'n'], ['Prix total', x * v.nombre * v.prix, 'm']] };
  },
  'volume-cylindre': v => {
    const r = v.diametre / 2, x = Math.PI * r * r * v.hauteur;
    return { titre: 'Volume en litres', valeur: x / 1000, unite: 'n', lignes: [['En cm³', x, 'n'], ['En m³', x / 1e6, 'n'], ['Surface du fond en cm²', Math.PI * r * r, 'n'], ['Surface du côté en cm²', Math.PI * v.diametre * v.hauteur, 'n']] };
  },
  'volume-m3': v => {
    const k = ({ m: 1, cm: 1e-6, mm: 1e-9 } as Record<string, number>)[v.unite], x = v.longueur * v.largeur * v.hauteur * k * v.nombre;
    return { titre: 'Volume en m³', valeur: x, unite: 'n', lignes: [['En litres', x * 1000, 'n'], ['Poids en kg selon la densité', x * 1000 * v.densite, 'n']] };
  },
  'perimetre-aire-cercle': v => {
    const r = v.connu === 'rayon' ? v.mesure : v.connu === 'diametre' ? v.mesure / 2 : v.connu === 'tour' ? v.mesure / 2 / Math.PI : Math.sqrt(v.mesure / Math.PI);
    return { titre: 'Périmètre', valeur: 2 * Math.PI * r, unite: 'n', lignes: [['Aire', Math.PI * r * r, 'n'], ['Rayon', r, 'n'], ['Diamètre', 2 * r, 'n']] };
  },
  'theoreme-pythagore': v => {
    const hyp = v.cherche === 'hypotenuse', x = hyp ? Math.hypot(v.a, v.b) : v.b > v.a ? Math.sqrt(v.b ** 2 - v.a ** 2) : null;
    if (x === null) return { titre: "L'hypoténuse doit être le plus grand côté", valeur: null, unite: 'n', lignes: [] };
    const autre = hyp ? v.b : x;
    return { titre: hyp ? 'Hypoténuse' : 'Côté manquant', valeur: x, unite: 'n', lignes: [['Aire du triangle', v.a * autre / 2, 'n'], ['Périmètre', hyp ? v.a + v.b + x : v.a + v.b + x, 'n'], ['Angle entre le côté A et l\'hypoténuse, en degrés', Math.atan2(autre, v.a) * 180 / Math.PI, 'n']] };
  },
  'calcul-fractions': v => {
    const [a, b, c, d] = [v.a, v.b, v.c, v.d].map(Math.round), [n0, d0] = v.op === 'plus' ? [a * d + c * b, b * d] : v.op === 'moins' ? [a * d - c * b, b * d] : v.op === 'fois' ? [a * c, b * d] : [a * d, b * c];
    if (!d0) return { titre: 'Division par zéro impossible', valeur: null, unite: 't', lignes: [] };
    const g = (pgcd(n0, d0) || 1) * Math.sign(d0), N = n0 / g, D = d0 / g;
    return { titre: 'Résultat simplifié', valeur: D === 1 ? `${N}` : `${N}/${D}`, unite: 't', lignes: [['En décimal', fr(N / D), 't'], ['En pourcentage', N / D * 100, 'p'], ['Avant simplification', `${n0}/${d0}`, 't']] };
  },
  'moyenne-mediane-ecart-type': v => {
    const l = [...(v.valeurs as number[])].sort((a, b) => a - b), N = l.length, m = l.reduce((a, b) => a + b, 0) / N, q = l.reduce((a, b) => a + (b - m) ** 2, 0);
    const med = N % 2 ? l[(N - 1) / 2] : (l[N / 2 - 1] + l[N / 2]) / 2;
    return { titre: 'Moyenne', valeur: m, unite: 'n', lignes: [['Médiane', med, 'n'], ['Écart-type (population entière)', Math.sqrt(q / N), 'n'], ['Écart-type (échantillon)', N > 1 ? Math.sqrt(q / (N - 1)) : 0, 'n'], ['Premier quartile', l[Math.ceil(N / 4) - 1], 'n'], ['Troisième quartile', l[Math.ceil(3 * N / 4) - 1], 'n'], ['Nombre de valeurs', N, 'n'], ['Somme', m * N, 'n']] };
  },
  'equation-second-degre': v => {
    if (!v.a) return { titre: 'A doit être différent de zéro', valeur: null, unite: 't', lignes: [] };
    const D = v.b * v.b - 4 * v.a * v.c, s = -v.b / (2 * v.a) + 0, r = Math.sqrt(Math.abs(D)) / (2 * Math.abs(v.a)), sommet: [string, number, Unite][] = [['Discriminant', D, 'n'], ['Abscisse du sommet', s, 'n'], ['Ordonnée du sommet', -D / (4 * v.a) + 0, 'n']];
    return { titre: D > 0 ? 'Deux solutions' : D === 0 ? 'Une solution' : 'Deux solutions complexes', valeur: D > 0 ? `${fr(s - r)} et ${fr(s + r)}` : D === 0 ? fr(s) : `${fr(s)} ± ${fr(r)} i`, unite: 't', lignes: sommet };
  },
  'racines-puissances': v => {
    const a = v.a, b = v.b, sci = (x: number) => { const [m, e] = x.toExponential(6).split('e'); return `${String(Number(m)).replace('.', ',')} × 10^${Number(e)}`; };
    const aff = (x: number) => (x !== 0 && (Math.abs(x) >= 1e15 || Math.abs(x) < 1e-6) ? sci(x) : sig(x));
    const non = (titre: string): Resultat => ({ titre, valeur: null, unite: 't', lignes: [] });
    if (v.mode === 'racine') {
      const impair = Number.isInteger(b) && b % 2 === 1;
      if (!Number.isInteger(b) || b < 2 || (a < 0 && !impair)) return non("Racine impossible : l'indice B doit être un entier d'au moins 2, et A positif si l'indice est pair");
      const x = b === 2 ? Math.sqrt(a) : (a < 0 ? -1 : 1) * Math.abs(a) ** (1 / b), r = Math.round(x), exact = Number.isInteger(a) && r ** b === a;
      return { titre: b === 2 ? 'Racine carrée' : b === 3 ? 'Racine cubique' : `Racine ${b}-ième`, valeur: aff(x), unite: 't', lignes: [['Partie entière du résultat', Math.trunc(x), 'n'], ['Entier le plus proche', r, 'n'], ['Le résultat est-il un entier exact ?', exact ? `Oui : ${r} puissance ${b} fait ${a}` : 'Non', 't']] };
    }
    if (v.mode === 'puissance') {
      const x = a ** b;
      if (!Number.isFinite(x) || (a < 0 && !Number.isInteger(b)) || (a === 0 && b < 0)) return non("Puissance impossible ou trop grande : zéro n'a pas de puissance négative, et un nombre négatif exige un exposant entier");
      return { titre: 'Puissance', valeur: aff(x), unite: 't', lignes: [['Notation scientifique', x === 0 ? '0' : sci(x), 't'], ['Inverse du résultat', x === 0 ? 'Non défini' : aff(1 / x), 't']] };
    }
    if (!(a > 0) || !(b > 0) || b === 1) return non('Logarithme impossible : A doit être strictement positif et la base B positive et différente de 1');
    const x = b === 10 ? Math.log10(a) : b === 2 ? Math.log2(a) : Math.log(a) / Math.log(b);
    return { titre: 'Logarithme', valeur: aff(x), unite: 't', lignes: [['Logarithme décimal (base 10)', aff(Math.log10(a)), 't'], ['Logarithme népérien (base e)', aff(Math.log(a)), 't'], ['Logarithme en base 2', aff(Math.log2(a)), 't']] };
  },
  'repartition-au-prorata': v => {
    const p: number[] = v.parts, S = p.reduce((s, x) => s + x, 0);
    if (p.length < 1 || p.length > 20 || p.some(x => !(x >= 0)) || !(S > 0)) return { titre: 'Saisissez de 1 à 20 coefficients positifs, dont le total est supérieur à zéro', valeur: null, unite: 'm', lignes: [] };
    const tc = Math.round(v.total * 100), brut = p.map(x => tc * x / S), part = brut.map(x => Math.floor(x + 1e-9));
    let reste = tc - part.reduce((s, x) => s + x, 0);
    brut.map((x, i) => [x - part[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).forEach(([, i]) => { if (reste > 0) { part[i]++; reste--; } });
    return { titre: 'Plus grosse part', valeur: Math.max(...part) / 100, unite: 'm', lignes: [...part.map((x, i): [string, number | string, Unite] => [`Part n° ${i + 1} (coefficient ${fr(p[i])}, soit ${fr(Math.round(p[i] / S * 1e4) / 100)} %)`, x / 100, 'm']), ['Total réparti', part.reduce((s, x) => s + x, 0) / 100, 'm'], ['Total des coefficients', fr(S), 't']] };
  },
  'pgcd-ppcm': v => {
    const a = Math.round(v.a), b = Math.round(v.b), g = pgcd(a, b);
    return { titre: 'PGCD', valeur: g, unite: 'n', lignes: [['PPCM', a * b / g, 'n'], ['Fraction A/B simplifiée', `${a / g}/${b / g}`, 't'], ['Premiers entre eux', g === 1 ? 'Oui' : 'Non', 't']] };
  },
  'convertir-binaire-hexadecimal': v => {
    const b = Number(v.base), t = String(v.nombre).trim().toLowerCase(), ok = { 2: /^[01]{1,52}$/, 8: /^[0-7]{1,17}$/, 10: /^\d{1,15}$/, 16: /^[0-9a-f]{1,13}$/ }[b as 2]!.test(t);
    if (!ok) return { titre: 'Ce nombre ne correspond pas à la base choisie', valeur: null, unite: 't', lignes: [] };
    const x = parseInt(t, b); return { titre: 'En décimal', valeur: String(x), unite: 't', lignes: [['En binaire', x.toString(2), 't'], ['En hexadécimal', x.toString(16).toUpperCase(), 't'], ['En octal', x.toString(8), 't'], ['Nombre de bits', x.toString(2).length, 'n']] };
  },
  'compteur-mots-caracteres': v => {
    const t = String(v.texte), m = t.match(/[\p{L}\p{N}]+(?:[-.,][\p{L}\p{N}]+)*/gu)?.length ?? 0, c = [...t].length;
    return { titre: 'Mots', valeur: m, unite: 'n', lignes: [['Caractères, espaces compris', c, 'n'], ['Caractères, sans les espaces', [...t.replace(/\s/g, '')].length, 'n'], ['Phrases', t.split(/[.!?…]+(?:\s|$)/).filter(x => x.trim()).length, 'n'], ['Temps de lecture à 230 mots par minute', m / 230 * 60, 'ms']] };
  },
  'franc-cfa-euro': v => {
    const e = v.sens === 'cfa' ? v.montant / 655.957 : v.montant, recu = e * (1 - v.frais / 100);
    return { titre: v.sens === 'cfa' ? 'En euros' : 'En francs CFA', valeur: v.sens === 'cfa' ? `${fr(Math.round(e * 100) / 100)} €` : `${fr(Math.round(e * 655.957))} F CFA`, unite: 't', lignes: [['Après les frais, en euros', `${fr(Math.round(recu * 100) / 100)} €`, 't'], ['Après les frais, en francs CFA', `${fr(Math.round(recu * 655.957))} F CFA`, 't']] };
  },
  'franc-francais-euro': v => {
    const F = 6.55957, e = v.sens === 'euro' ? v.montant : v.sens === 'ancien' ? v.montant / 100 / F : v.montant / F, p = (x: number, u: string) => `${fr(Math.round(x * 100) / 100)} ${u}`;
    return { titre: v.sens === 'euro' ? 'En francs' : 'En euros', valeur: v.sens === 'euro' ? p(e * F, 'F') : p(e, '€'), unite: 't', lignes: [['En francs', p(e * F, 'F'), 't'], ['En anciens francs', p(e * F * 100, 'AF'), 't'], ['En euros', p(e, '€'), 't']] };
  },
  'convertir-cm-pouces': v => {
    const c = v.sens === 'cm' ? v.mesure : v.sens === 'pouces' ? v.mesure * 2.54 : v.mesure * 30.48, p = c / 2.54, pi = Math.floor(Math.round(p * 100) / 1200);
    return { titre: v.sens === 'cm' ? 'En pouces' : 'En centimètres', valeur: v.sens === 'cm' ? p : c, unite: 'n', lignes: [['En pieds et pouces', `${pi} pi ${fr(Math.round((p - pi * 12) * 100) / 100)} po`, 't'], ['En centimètres', c, 'n'], ['En mètres', c / 100, 'n']] };
  },
  'resistance-code-couleur': v => {
    const x = (Number(v.a) * 10 + Number(v.b)) * Math.pow(10, Number(v.m)), t = Number(v.t) / 100, f = (y: number) => y >= 1e6 ? `${fr(y / 1e6)} MΩ` : y >= 1e3 ? `${fr(y / 1e3)} kΩ` : `${fr(y)} Ω`;
    return { titre: 'Résistance', valeur: f(x), unite: 't', lignes: [['Tolérance (plus ou moins)', t * 100, 'p'], ['Valeur minimale', f(x * (1 - t)), 't'], ['Valeur maximale', f(x * (1 + t)), 't']] };
  },
  'loi-ohm': v => {
    const [U, I, R] = v.connu === 'ui' ? [v.a, v.b, v.a / v.b] : v.connu === 'ur' ? [v.a, v.a / v.b, v.b] : [v.a * v.b, v.a, v.b];
    return { titre: 'Puissance en watts', valeur: U * I, unite: 'n', lignes: [['Tension en volts', U, 'n'], ['Intensité en ampères', I, 'n'], ['Résistance en ohms', R, 'n']] };
  },
  'joint-carrelage': v => {
    const c = (v.longueur + v.largeur) * 10 / (v.longueur * v.largeur * 100) * v.epaisseur * v.joint * v.densite, x = c * v.surface * 1.1;
    return { titre: 'Mortier de joint en kg', valeur: x, unite: 'n', lignes: [['Consommation en kg par m²', c, 'n'], ['Sacs à acheter', Math.ceil(x / v.sac - 1e-9), 'n']] };
  },
  'quantite-gravier': v => {
    const m = v.longueur * v.largeur * v.epaisseur / 100, t = m * v.densite;
    return { titre: 'Poids en tonnes', valeur: t, unite: 'n', lignes: [['Volume en m³', m, 'n'], ['Surface en m²', v.longueur * v.largeur, 'n'], ['Sacs de 25 kg', Math.ceil(t * 40 - 1e-9), 'n'], ['Prix total', t * v.prix, 'm']] };
  },
  'quantite-raclette': v => {
    const p = v.adultes + v.enfants / 2;
    return { titre: 'Fromage en grammes', valeur: p * v.fromage, unite: 'n', lignes: [['Charcuterie en grammes', p * v.charcuterie, 'n'], ['Pommes de terre en grammes', p * v.pommes, 'n'], ['Prix du fromage', p * v.fromage / 1000 * v.prix, 'm']] };
  },
  'taille-soutien-gorge': v => {
    const d = Math.round(v.dessous / 5) * 5 + 15, e = v.poitrine - v.dessous, B = ['AA', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], i = Math.round((e - 11) / 2);
    if (i < 0 || i >= B.length) return { titre: 'Mesures hors du tableau courant', valeur: null, unite: 't', lignes: [] };
    return { titre: 'Taille française indicative', valeur: `${d}${B[i]}`, unite: 't', lignes: [['Taille européenne (Allemagne, Suisse)', `${d - 15}${B[i]}`, 't'], ['Écart entre les deux mesures, en cm', e, 'n'], ['Taille voisine, dos plus large', i > 0 ? `${d + 5}${B[i - 1]}` : '—', 't'], ['Taille voisine, dos plus serré', i < B.length - 1 ? `${d - 5}${B[i + 1]}` : '—', 't']] };
  },
  'convertisseur-temperature': v => {
    const c = v.de === 'f' ? (v.valeur - 32) * 5 / 9 : v.de === 'k' ? v.valeur - 273.15 : v.valeur;
    if (c < -273.15 - 1e-9) return { titre: 'Sous le zéro absolu', valeur: null, unite: 't', lignes: [] };
    const out = { c, f: c * 9 / 5 + 32, k: c + 273.15 } as Record<string, number>, nom = { c: '°C', f: '°F', k: 'K' } as Record<string, string>;
    return { titre: `Température en ${nom[v.vers]}`, valeur: out[v.vers], unite: 'n', lignes: [['En degrés Celsius', out.c, 'n'], ['En degrés Fahrenheit', out.f, 'n'], ['En kelvins', out.k, 'n']] };
  },
  'proportions-image': v => {
    if (!(v.largeur > 0 && v.hauteur > 0 && v.nouvelle > 0)) return { titre: 'Dimensions à renseigner', valeur: null, unite: 't', lignes: [] };
    const l = Math.round(v.largeur), h = Math.round(v.hauteur), g = pgcd(l, h), r = v.largeur / v.hauteur;
    const x = v.connue === 'largeur' ? v.nouvelle / r : v.nouvelle * r;
    return { titre: v.connue === 'largeur' ? 'Nouvelle hauteur en pixels' : 'Nouvelle largeur en pixels', valeur: Math.round(x), unite: 'n', lignes: [['Format simplifié', `${l / g}:${h / g}`, 't'], ['Rapport largeur ÷ hauteur', r, 'n'], ['Valeur exacte avant arrondi', x, 'n']] };
  },
  'combinaisons-arrangements': v => {
    const N = Math.round(v.n), K = Math.round(v.k);
    if (K > N || N < 0 || K < 0) return { titre: 'k doit être inférieur ou égal à n', valeur: null, unite: 't', lignes: [] };
    const f = (a: number, b: number) => { let r = BigInt(1); for (let i = a; i <= b; i++) r *= BigInt(i); return r; };
    const g = (x: bigint) => x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const arr = f(N - K + 1, N), fk = f(1, K);
    return { titre: `Combinaisons de ${K} parmi ${N}`, valeur: g(arr / fk), unite: 't', lignes: [['Arrangements (l\'ordre compte)', g(arr), 't'], [`Factorielle de ${K}`, g(fk), 't'], [`Factorielle de ${N}`, g(f(1, N)), 't']] };
  },
  'surface-toiture': v => {
    const a = v.pente * Math.PI / 180, plan = (v.longueur + 2 * v.debord) * (v.largeur + 2 * v.debord), s = plan / Math.cos(a);
    return { titre: 'Surface de couverture en m²', valeur: s, unite: 'n', lignes: [['Surface vue du dessus, débords compris', plan, 'n'], ['Coefficient de pente', 1 / Math.cos(a), 'n'], ['Avec 10 % de pertes', s * 1.1, 'n'], ['Longueur d\'un rampant en mètres', (v.largeur / 2 + v.debord) / Math.cos(a), 'n']] };
  },
  'nombre-parpaings': v => {
    const net = Math.max(0, v.longueur * v.hauteur - v.ouvertures), j = v.joint / 1000, par = 1 / ((v.bloc_l / 100 + j) * (v.bloc_h / 100 + j)), x = net * par;
    const haut = (z: number) => Math.ceil(z - 1e-9);
    return { titre: 'Nombre de blocs', valeur: haut(x), unite: 'n', lignes: [['Surface à monter en m²', net, 'n'], ['Blocs par m²', par, 'n'], ['Avec 5 % de casse', haut(x * 1.05), 'n'], ['Nombre de rangs', haut(v.hauteur / (v.bloc_h / 100 + j)), 'n']] };
  },
  'van-investissement': v => {
    const F = [v.f1, v.f2, v.f3, v.f4, v.f5], r = v.taux / 100;
    const van = (t: number) => F.reduce((s, x, i) => s + x / Math.pow(1 + t, i + 1), -v.investissement);
    let tri: number | string = 'Non défini';
    if (v.investissement > 0 && van(-0.99) * van(10) < 0) { let a = -0.99, b = 10; for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (van(a) * van(m) <= 0) b = m; else a = m; } tri = (a + b) / 2 * 100; }
    let cum = 0, retour: number | string = 'Non récupéré en 5 ans';
    for (let i = 0; i < 5; i++) { if (F[i] > 0 && cum + F[i] >= v.investissement) { retour = i + (v.investissement - cum) / F[i]; break; } cum += F[i]; }
    return { titre: 'Valeur actuelle nette', valeur: van(r), unite: 'm', lignes: [['Taux de rentabilité interne', tri, typeof tri === 'number' ? 'p' : 't'], ['Délai de récupération en années', retour, typeof retour === 'number' ? 'n' : 't'], ['Total des flux reçus', F.reduce((s, x) => s + x, 0), 'm']] };
  },
  'convertir-poids': v => convertir(v, POIDS),
  'convertir-distance': v => convertir(v, LONGUEUR),
  'convertir-volume-cuisine': v => convertir(v, VOLUME),
  'convertir-surface': v => convertir(v, SURFACE),
  'chiffres-romains': v => {
    if (v.sens === 'romain') {
      const n = Math.round(v.saisie);
      if (!Number.isFinite(n) || n < 1 || n > 3999) return { titre: 'Les chiffres romains usuels vont de 1 à 3 999', valeur: null, unite: 't', lignes: [] };
      return { titre: 'En chiffres romains', valeur: enRomain(n), unite: 't', lignes: [['Nombre saisi', n, 'n']] };
    }
    const t = String(v.saisie).trim().toUpperCase();
    let n = 0, i = 0;
    for (const [x, r] of ROMAINS) while (t.startsWith(r, i)) { n += x; i += r.length; }
    if (t === '' || i !== t.length || enRomain(n) !== t) return { titre: "Ce n'est pas un nombre romain valide (lettres I, V, X, L, C, D, M)", valeur: null, unite: 't', lignes: [] };
    return { titre: 'En chiffres arabes', valeur: n, unite: 'n', lignes: [['Écriture normalisée', t, 't']] };
  },
  'nombre-en-lettres': v => {
    const tot = Math.round(v.montant * 100);
    if (!Number.isFinite(tot) || tot < 0 || tot > 99999999999) return { titre: 'Entrez un nombre de 0 à 999 999 999,99', valeur: null, unite: 't', lignes: [] };
    const e = Math.floor(tot / 100), ct = tot % 100, maj = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
    if (v.format === 'nombre') {
      if (ct > 0) return { titre: 'Choisissez « Montant en euros » pour écrire des décimales', valeur: null, unite: 't', lignes: [] };
      return { titre: 'En toutes lettres', valeur: enLettres(e), unite: 't', lignes: [['Avec majuscule', maj(enLettres(e)), 't']] };
    }
    const mot = e % 1e6 === 0 && e > 0 ? ' d’euros' : e >= 2 ? ' euros' : ' euro';
    const s = enLettres(e) + mot + (ct > 0 ? ` et ${enLettres(ct)} centime${ct > 1 ? 's' : ''}` : '');
    return { titre: 'Montant en lettres', valeur: s, unite: 't', lignes: [['Pour un chèque, avec majuscule', maj(s), 't'], ['Montant en chiffres', `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(tot / 100)} €`, 't']] };
  },
  'date-de-paques': v => {
    const an = Math.round(v.annee);
    if (!(an >= 1583 && an <= 9999)) return { titre: 'Le calcul vaut pour les années 1583 à 9999', valeur: null, unite: 't', lignes: [] };
    const p = paques(an);
    return { titre: `Dimanche de Pâques ${an}`, valeur: p, unite: 'd', lignes: [['Mercredi des Cendres', p - 46, 'd'], ['Vendredi saint', p - 2, 'd'], ['Lundi de Pâques', p + 1, 'd'], ['Ascension (jeudi)', p + 39, 'd'], ['Dimanche de Pentecôte', p + 49, 'd'], ['Lundi de Pentecôte', p + 50, 'd']] };
  },
  'poids-volumetrique': v => {
    const vol = v.diviseur > 0 ? v.longueur * v.largeur * v.hauteur / v.diviseur : 0, fact = Math.max(vol, v.poids);
    return { titre: 'Poids facturable du colis', valeur: fact, unite: 'n', lignes: [['Poids volumétrique par colis (kg)', vol, 'n'], ['Poids réel par colis (kg)', v.poids, 'n'], ['Poids facturable total (kg)', fact * v.colis, 'n'], ['Le transporteur retient', vol > v.poids ? 'Le poids volumétrique' : 'Le poids réel', 't']] };
  },
  'pate-a-pizza': v => {
    const total = v.pizzas * v.boule, farine = total / (1 + v.hydratation / 100 + v.sel / 100 + v.levure / 100);
    return { titre: 'Farine à prévoir (g)', valeur: farine, unite: 'n', lignes: [['Pâte totale (g)', total, 'n'], ['Eau (g)', farine * v.hydratation / 100, 'n'], ['Sel (g)', farine * v.sel / 100, 'n'], ['Levure fraîche de boulanger (g)', farine * v.levure / 100, 'n']] };
  },
  'proportions-recette': v => {
    const k = v.prevu > 0 ? v.voulu / v.prevu : 0;
    return { titre: 'Quantité à prévoir', valeur: v.quantite * k, unite: 'n', lignes: [['Coefficient multiplicateur', k, 'n'], ['Quantité par personne', v.prevu > 0 ? v.quantite / v.prevu : 0, 'n']] };
  },
  'escompte-reglement': v => {
    const d = v.remise / 100, j = v.echeance - v.delai;
    const simple = j > 0 && d < 1 ? d / (1 - d) * 365 / j * 100 : 0, compose = j > 0 && d < 1 ? (Math.pow(1 / (1 - d), 365 / j) - 1) * 100 : 0;
    return { titre: 'Taux annuel équivalent', valeur: simple, unite: 'p', lignes: [['Économie si vous payez vite', v.montant * d, 'm'], ['Montant à payer avec l\'escompte', v.montant * (1 - d), 'm'], ['Jours gagnés sur l\'échéance', j, 'n'], ['Taux annuel équivalent avec réinvestissement', compose, 'p']] };
  },
  'delai-recuperation': v => {
    const net = v.gain - v.charges;
    if (!(net > 0)) return { titre: 'Délai de récupération', valeur: 'Jamais : le gain net est nul ou négatif', unite: 't', lignes: [['Gain net par mois', net, 'm']] };
    const mois = v.investissement / net;
    return { titre: 'Délai de récupération (mois)', valeur: mois, unite: 'n', lignes: [['Gain net par mois', net, 'm'], ['Délai en années', mois / 12, 'n'], ['Gain net après 3 ans, investissement déduit', net * 36 - v.investissement, 'm']] };
  },
  'convertir-pression': v => convertir(v, PRESSION),
  'convertir-vitesse': v => convertir(v, VITESSE),
  'convertir-octets': v => convertir(v, OCTETS),
  'convertir-angles': v => convertir(v, ANGLES),
  'taux-attrition': v => {
    const t = v.debut > 0 ? v.perdus / v.debut : 0, m = v.mois > 0 ? v.mois : 1;
    if (!(t > 0 && t < 1)) return { titre: "Taux d'attrition", valeur: t * 100, unite: 'p', lignes: [] };
    return { titre: "Taux d'attrition sur la période", valeur: t * 100, unite: 'p', lignes: [['Durée de vie moyenne d\'un client (mois)', m / t, 'n'], ['Taux d\'attrition sur 12 mois', (1 - Math.pow(1 - t, 12 / m)) * 100, 'p'], ['Clients restants après 12 mois, sans nouveaux clients', v.debut * Math.pow(1 - t, 12 / m), 'n']] };
  },
  'offre-lot-remise': v => {
    const tot = v.payes + v.offerts;
    if (!(tot > 0)) return { titre: 'Remise réelle', valeur: 0, unite: 'p', lignes: [] };
    return { titre: 'Remise réelle', valeur: v.offerts / tot * 100, unite: 'p', lignes: [['Prix à payer pour le lot', v.prix * v.payes, 'm'], ['Prix réel par article', v.prix * v.payes / tot, 'm'], ['Économie sur le lot', v.prix * v.offerts, 'm']] };
  },
  'suites-numeriques': v => {
    const n = Math.floor(v.rang), geo = v.type === 'geo';
    if (!(n >= 1)) return { titre: 'Indiquez un rang entier au moins égal à 1', valeur: null, unite: 'n', lignes: [] };
    const u = geo ? v.premier * Math.pow(v.raison, n - 1) : v.premier + (n - 1) * v.raison;
    const s = geo ? (v.raison === 1 ? n * v.premier : v.premier * (1 - Math.pow(v.raison, n)) / (1 - v.raison)) : n * (v.premier + u) / 2;
    return { titre: `Terme de rang ${n}`, valeur: u, unite: 'n', lignes: [[`Somme des ${n} premiers termes`, s, 'n']] };
  },
  'decomposition-premiers': v => {
    let x = Math.floor(v.nombre);
    if (!(x >= 2 && x <= 1e12)) return { titre: 'Entrez un entier entre 2 et 1 000 000 000 000', valeur: null, unite: 'n', lignes: [] };
    const orig = x, f: [number, number][] = [];
    for (let p = 2; p * p <= x; p += p === 2 ? 1 : 2) { let k = 0; while (x % p === 0) { x /= p; k++; } if (k) f.push([p, k]); }
    if (x > 1) f.push([x, 1]);
    const sup = (k: number) => String(k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
    const txt = f.map(([p, k]) => k > 1 ? `${p}${sup(k)}` : `${p}`).join(' × ');
    const nb = f.reduce((a, [, k]) => a * (k + 1), 1), som = f.reduce((a, [p, k]) => a * (Math.pow(p, k + 1) - 1) / (p - 1), 1);
    return { titre: `${fr(orig)} = ${txt}`, valeur: f.length === 1 && f[0][1] === 1 ? 'Nombre premier' : txt, unite: 't', lignes: [['Nombre de diviseurs', nb, 'n'], ['Somme des diviseurs', som, 'n']] };
  },
  'aire-triangle': v => {
    const [a, b, c] = [v.a, v.b, v.c], p = (a + b + c) / 2, d = p * (p - a) * (p - b) * (p - c);
    if (!(a > 0 && b > 0 && c > 0 && d > 0)) return { titre: 'Ces trois côtés ne forment pas un triangle', valeur: null, unite: 'n', lignes: [] };
    const A = Math.sqrt(d), t = [a, b, c].sort((x, y) => x - y), eps = 1e-9 * t[2] * t[2];
    const type = Math.abs(t[0] * t[0] + t[1] * t[1] - t[2] * t[2]) < eps ? 'rectangle' : t[0] * t[0] + t[1] * t[1] < t[2] * t[2] ? 'obtusangle' : 'acutangle';
    const forme = Math.abs(a - b) < 1e-12 && Math.abs(b - c) < 1e-12 ? 'équilatéral' : (Math.abs(a - b) < 1e-12 || Math.abs(b - c) < 1e-12 || Math.abs(a - c) < 1e-12) ? 'isocèle' : 'scalène';
    return { titre: 'Aire du triangle', valeur: A, unite: 'n', lignes: [['Périmètre', 2 * p, 'n'], ['Hauteur relative au côté c', 2 * A / c, 'n'], ['Nature du triangle', `${forme}, ${type}`, 't']] };
  },
  'volume-sphere-cone': v => {
    const a = v.a, h = v.h, pi = Math.PI;
    if (v.forme === 'sphere') return { titre: 'Volume de la sphère', valeur: 4 / 3 * pi * a ** 3, unite: 'n', lignes: [['Aire de la surface', 4 * pi * a * a, 'n']] };
    if (v.forme === 'cone') return { titre: 'Volume du cône', valeur: pi * a * a * h / 3, unite: 'n', lignes: [['Aire totale (base comprise)', pi * a * (a + Math.hypot(a, h)), 'n'], ['Génératrice (côté oblique)', Math.hypot(a, h), 'n']] };
    return { titre: 'Volume de la pyramide à base carrée', valeur: a * a * h / 3, unite: 'n', lignes: [['Aire totale (base comprise)', a * a + 2 * a * Math.hypot(a / 2, h), 'n'], ['Hauteur d\'une face triangulaire', Math.hypot(a / 2, h), 'n']] };
  },
  'equation-de-droite': v => {
    const dx = v.x2 - v.x1, dy = v.y2 - v.y1;
    if (dx === 0 && dy === 0) return { titre: 'Les deux points sont identiques', valeur: null, unite: 'n', lignes: [] };
    const lignes: [string, number | string, Unite][] = [['Distance entre les deux points', Math.hypot(dx, dy), 'n'], ['Milieu du segment, abscisse', (v.x1 + v.x2) / 2, 'n'], ['Milieu du segment, ordonnée', (v.y1 + v.y2) / 2, 'n']];
    if (dx === 0) return { titre: `Droite verticale : x = ${fr(v.x1)}`, valeur: `x = ${fr(v.x1)}`, unite: 't', lignes };
    const m = dy / dx, b = v.y1 - m * v.x1;
    return { titre: 'Coefficient directeur (pente)', valeur: m, unite: 'n', lignes: [['Ordonnée à l\'origine', b, 'n'], ['Équation de la droite', `y = ${fr(m)}x ${b < 0 ? '−' : '+'} ${fr(Math.abs(b))}`, 't'], ...lignes] };
  },
  'coordonnees-gps': v => {
    const dec = (x: number) => x.toFixed(6).replace('.', ',').replace('-', '−');
    if (v.mode === 'dms') {
      const x = v.deg, a = Math.abs(x);
      if (!(a <= 180)) return { titre: 'Une coordonnée ne dépasse pas 180 degrés', valeur: null, unite: 'n', lignes: [] };
      let d = Math.floor(a), m = Math.floor((a - d) * 60), sc = Math.round(((a - d) * 60 - m) * 60 * 100) / 100;
      if (sc >= 60) { sc -= 60; m += 1; } if (m >= 60) { m -= 60; d += 1; }
      return { titre: 'Degrés, minutes, secondes', valeur: `${x < 0 ? '−' : ''}${d}° ${m}′ ${sc.toFixed(2).replace('.', ',')}″`, unite: 't', lignes: [['Degrés décimaux', dec(x), 't'], ['Signe', x < 0 ? 'Sud pour une latitude, Ouest pour une longitude' : 'Nord pour une latitude, Est pour une longitude', 't']] };
    }
    if (!(v.min < 60 && v.sec < 60 && v.deg <= 180)) return { titre: 'Minutes et secondes doivent rester sous 60', valeur: null, unite: 'n', lignes: [] };
    const a = v.deg + v.min / 60 + v.sec / 3600, x = v.signe === 'neg' ? -a : a;
    return { titre: 'Degrés décimaux', valeur: dec(x), unite: 't', lignes: [['Valeur absolue', dec(a), 't'], ['Hémisphère', x < 0 ? 'Sud ou Ouest' : 'Nord ou Est', 't']] };
  },
  'distance-gps': v => {
    const r = Math.PI / 180, R = 6371.0088;
    if (Math.abs(v.lat1) > 90 || Math.abs(v.lat2) > 90 || Math.abs(v.lon1) > 180 || Math.abs(v.lon2) > 180) return { titre: 'Latitude entre −90 et 90, longitude entre −180 et 180', valeur: null, unite: 'n', lignes: [] };
    const f1 = v.lat1 * r, f2 = v.lat2 * r, dl = (v.lon2 - v.lon1) * r;
    const h = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
    const km = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
    const cap = (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / r + 360) % 360;
    return { titre: 'Distance à vol d\'oiseau (km)', valeur: km, unite: 'n', lignes: [['En miles', km / 1.609344, 'n'], ['En milles marins', km / 1.852, 'n'], ['Cap initial (degrés depuis le nord)', km < 1e-9 ? 0 : cap, 'n']] };
  },
  'dilution-produit': v => {
    if (v.mode === 'ratio') {
      const prod = v.volume / (v.parts + 1), eau = v.volume - prod;
      return { titre: 'Produit à verser (litres)', valeur: prod, unite: 'n', lignes: [['Produit en millilitres', prod * 1000, 'n'], ['Eau à ajouter (litres)', eau, 'n'], ['Concentration obtenue', 100 / (v.parts + 1), 'p']] };
    }
    if (!(v.c1 > 0) || v.c2 > v.c1) return { titre: 'La concentration voulue doit être inférieure à celle du produit', valeur: null, unite: 'n', lignes: [] };
    const prod = v.volume * v.c2 / v.c1;
    return { titre: 'Produit à verser (litres)', valeur: prod, unite: 'n', lignes: [['Produit en millilitres', prod * 1000, 'n'], ['Eau à ajouter (litres)', v.volume - prod, 'n'], ['Parts d\'eau pour 1 part de produit', prod > 0 ? (v.volume - prod) / prod : 0, 'n']] };
  },
  'systeme-equations': v => {
    const { a1, b1, c1, a2, b2, c2 } = v, D = a1 * b2 - a2 * b1;
    const nul = (a: number, b: number) => a === 0 && b === 0;
    if ((nul(a1, b1) && c1 !== 0) || (nul(a2, b2) && c2 !== 0)) return { titre: 'Aucune solution', valeur: 'aucune solution', unite: 't', lignes: [['Raison', 'Une équation se réduit à 0 = un nombre non nul', 't']] };
    if (nul(a1, b1) || nul(a2, b2)) return { titre: 'Une infinité de solutions', valeur: 'infinité de solutions', unite: 't', lignes: [['Raison', 'Une des équations est toujours vraie', 't']] };
    const Dx = c1 * b2 - c2 * b1, Dy = a1 * c2 - a2 * c1;
    if (D === 0) return Dx === 0 && Dy === 0
      ? { titre: 'Une infinité de solutions', valeur: 'infinité de solutions', unite: 't', lignes: [['Raison', 'Les deux équations décrivent la même droite', 't']] }
      : { titre: 'Aucune solution', valeur: 'aucune solution', unite: 't', lignes: [['Raison', 'Les deux droites sont parallèles et distinctes', 't']] };
    const x = Dx / D, y = Dy / D;
    return { titre: 'Solution du système', valeur: `x = ${fr(x)} ; y = ${fr(y)}`, unite: 't', lignes: [['x', x, 'n'], ['y', y, 'n'], ['Déterminant', D, 'n']] };
  },
  'taille-echantillon': v => {
    const z = ({ '90': 1.6448536, '95': 1.9599640, '99': 2.5758293 } as Record<string, number>)[v.niveau], p = v.proportion / 100, e = v.marge / 100;
    if (!(e > 0) || p > 1) return { titre: 'Marge d\'erreur à renseigner', valeur: null, unite: 'n', lignes: [] };
    const n0 = z * z * p * (1 - p) / (e * e);
    const n = v.population > 0 ? n0 / (1 + (n0 - 1) / v.population) : n0;
    return { titre: 'Taille d\'échantillon nécessaire', valeur: Math.ceil(n - 1e-9), unite: 'n', lignes: [['Sans correction de population', Math.ceil(n0 - 1e-9), 'n'], ['Valeur critique z', z, 'n']] };
  },
  'test-ab': v => {
    const { na, ca, nb, cb } = v;
    if (!(na > 0 && nb > 0) || ca > na || cb > nb) return { titre: 'Les conversions ne peuvent pas dépasser les visiteurs', valeur: null, unite: 'n', lignes: [] };
    const pa = ca / na, pb = cb / nb, pool = (ca + cb) / (na + nb), se = Math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb));
    if (se === 0) return { titre: 'Aucune variation à comparer', valeur: null, unite: 'n', lignes: [] };
    const z = (pb - pa) / se, erfc = (x: number) => { const t = 1 / (1 + 0.5 * Math.abs(x)); const r = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
    const pv = erfc(Math.abs(z) / Math.SQRT2);
    return { titre: 'Probabilité que l\'écart vienne du hasard', valeur: pv * 100, unite: 'p', lignes: [['Taux de conversion de A', pa * 100, 'p'], ['Taux de conversion de B', pb * 100, 'p'], ['Écart relatif de B par rapport à A', pa > 0 ? (pb / pa - 1) * 100 : 0, 'p'], ['Indicateur z', z, 'n'], ['Verdict à 95 %', pv < 0.05 ? 'Écart significatif' : 'Écart non significatif : le hasard suffit à l\'expliquer', 't']] };
  },
  'taux-effectif-pret': v => {
    const N = Math.round(v.annees * 12), r0 = v.taux / 1200;
    const mens = r0 === 0 ? v.montant / N : v.montant * r0 / (1 - (1 + r0) ** -N), P = mens + v.assurance, net = v.montant - v.frais;
    if (!(net > 0)) return { titre: 'Les frais dépassent le capital emprunté', valeur: null, unite: 'n', lignes: [] };
    const vaut = (r: number) => r === 0 ? P * N : P * (1 - (1 + r) ** -N) / r;
    let lo = 0, hi = 1;
    if (vaut(0) < net) return { titre: 'Le total remboursé est inférieur au capital net reçu', valeur: null, unite: 'n', lignes: [] };
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (vaut(mid) > net) lo = mid; else hi = mid; }
    const rm = (lo + hi) / 2, eff = ((1 + rm) ** 12 - 1) * 100;
    return { titre: 'Taux effectif annuel', valeur: eff, unite: 'p', lignes: [['Mensualité hors assurance', mens, 'm'], ['Mensualité assurance comprise', P, 'm'], ['Coût total (intérêts, frais, assurance)', P * N - v.montant + v.frais, 'm'], ['Taux nominal annuel saisi', v.taux, 'p']] };
  },
  'convertir-puissance': v => convertir(v, PUISSANCE),
  'convertir-energie': v => convertir(v, ENERGIE),
  'net-promoter-score': v => {
    const P = Math.max(0, Math.round(v.promoteurs)), A = Math.max(0, Math.round(v.passifs)), D = Math.max(0, Math.round(v.detracteurs)), N = P + A + D;
    if (N === 0) return { titre: 'Saisissez au moins une réponse', valeur: null, unite: 'n', lignes: [] };
    const a = P / N, b = D / N, nps = (a - b) * 100, marge = 1.96 * Math.sqrt(Math.max(0, a + b - (a - b) ** 2) / N) * 100;
    return { titre: 'Net Promoter Score', valeur: nps, unite: 'n', lignes: [['Part de promoteurs', a * 100, 'p'], ['Part de passifs', A / N * 100, 'p'], ['Part de détracteurs', b * 100, 'p'], ['Nombre de réponses', N, 'n'], ['Marge d\'erreur à 95 % (en points)', marge, 'n']] };
  },
  'loi-binomiale': v => {
    const N = Math.round(v.n), K = Math.round(v.k), q = v.p / 100;
    if (!(N >= 1) || K < 0 || K > N) return { titre: 'k doit être compris entre 0 et n', valeur: null, unite: 't', lignes: [] };
    const lf = [0]; for (let i = 1; i <= N; i++) lf[i] = lf[i - 1] + Math.log(i);
    const pmf = (i: number) => q <= 0 ? (i === 0 ? 1 : 0) : q >= 1 ? (i === N ? 1 : 0) : Math.exp(lf[N] - lf[i] - lf[N - i] + i * Math.log(q) + (N - i) * Math.log(1 - q));
    let egal = 0, moins = 0, plus = 0; for (let i = 0; i <= N; i++) { const x = pmf(i); if (i === K) egal = x; if (i <= K) moins += x; if (i >= K) plus += x; }
    return { titre: `Probabilité d'obtenir exactement ${K} succès`, valeur: egal * 100, unite: 'p', lignes: [[`Au plus ${K} succès`, Math.min(100, moins * 100), 'p'], [`Au moins ${K} succès`, Math.min(100, plus * 100), 'p'], ['Espérance (nombre moyen de succès)', N * q, 'n'], ['Écart type', Math.sqrt(N * q * (1 - q)), 'n']] };
  },
  'loyer-leasing-loa': v => {
    const i = v.taux / 1200, N = Math.round(v.mois), fin = Math.max(0, v.prix - v.apport);
    const actu = v.residuelle / Math.pow(1 + i, N), base = fin - actu;
    if (base < 0) return { titre: 'La valeur finale dépasse le montant financé', valeur: null, unite: 'n', lignes: [] };
    const loyer = i === 0 ? base / N : base * i / (1 - Math.pow(1 + i, -N));
    const total = v.apport + loyer * N + v.residuelle;
    return { titre: 'Loyer mensuel', valeur: loyer, unite: 'm', lignes: [['Total des loyers', loyer * N, 'm'], ['Coût total si vous gardez le bien', total, 'm'], ['Coût du crédit', total - v.prix, 'm'], ['Coût si vous rendez le bien', v.apport + loyer * N, 'm']] };
  },
  'additionner-heures': v => {
    const a = v.h1 * 60 + v.m1, b = v.h2 * 60 + v.m2, t = v.op === 'moins' ? a - b : a + b;
    return { titre: v.op === 'moins' ? 'Durée restante' : 'Durée totale', valeur: t, unite: 'hm', lignes: [['Total en minutes', t, 'n'], ['En heures décimales', t / 60, 'n']] };
  },
  'prix-de-revient-moyen': v => {
    const lots: [number, number][] = [[v.q1, v.p1], [v.q2, v.p2], [v.q3, v.p3]];
    const q = lots.reduce((s, [a]) => s + a, 0), cout = lots.reduce((s, [a, b]) => s + a * b, 0) + v.frais;
    if (!(v.q1 > 0) || !(q > 0)) return { titre: 'Quantité à renseigner', valeur: null, unite: 't', lignes: [] };
    const pru = cout / q, valeur = q * v.cours;
    return { titre: 'Prix de revient unitaire', valeur: pru, unite: 'm', lignes: [['Quantité totale', q, 'n'], ['Total investi, frais compris', cout, 'm'], ['Valeur au cours actuel', valeur, 'm'], ['Gain ou perte', valeur - cout, 'm'], ['Gain ou perte en pourcentage', cout > 0 ? (valeur - cout) / cout * 100 : 0, 'p']] };
  },
  'acheter-ou-louer': v => {
    const N = Math.round(v.horizon * 12), M = Math.round(v.duree * 12), t = v.taux / 1200, r = v.rendement / 1200;
    const emprunt = v.prix * (1 + v.frais / 100) - v.apport;
    if (!(v.prix > 0) || v.apport < 0 || emprunt < 0) return { titre: 'Apport trop élevé ou prix à renseigner', valeur: null, unite: 't', lignes: [] };
    const mens = emprunt === 0 ? 0 : t === 0 ? emprunt / M : emprunt * t / (1 - (1 + t) ** -M);
    const charges = v.prix * v.charges / 100 / 12;
    let dette = emprunt, epProp = 0, epLoc = v.apport, coutAchat = v.apport, coutLoc = 0;
    for (let i = 0; i < N; i++) {
      epProp *= 1 + r; epLoc *= 1 + r;
      const loyer = v.loyer * (1 + v.hausseLoyer / 100) ** Math.floor(i / 12);
      let paye = charges;
      if (i < M) { paye += mens; dette = dette * (1 + t) - mens; }
      coutAchat += paye; coutLoc += loyer;
      if (paye > loyer) epLoc += paye - loyer; else epProp += loyer - paye;
    }
    if (dette < 0) dette = 0;
    const bien = v.prix * (1 + v.valorisation / 100) ** v.horizon, prop = bien - dette + epProp, loc = epLoc, ecart = prop - loc;
    return { titre: ecart >= 0 ? 'Avantage à acheter' : 'Avantage à louer', valeur: Math.abs(ecart), unite: 'm', lignes: [['Patrimoine si vous achetez', prop, 'm'], ['Patrimoine si vous louez', loc, 'm'], ['Mensualité du prêt', mens, 'm'], ['Valeur du bien à la fin', bien, 'm'], ['Capital restant dû à la fin', dette, 'm'], ['Total dépensé en loyers', coutLoc, 'm'], ['Total dépensé par le propriétaire, apport compris', coutAchat, 'm']] };
  },
  'trigonometrie-triangle-rectangle': v => {
    if (!(v.angle > 0 && v.angle < 90 && v.valeur > 0)) return { titre: "L'angle doit être entre 0 et 90 degrés", valeur: null, unite: 't', lignes: [] };
    const a = v.angle * Math.PI / 180, h = v.cote === 'hypotenuse' ? v.valeur : v.cote === 'adjacent' ? v.valeur / Math.cos(a) : v.valeur / Math.sin(a);
    const adj = h * Math.cos(a), opp = h * Math.sin(a);
    return { titre: 'Hypoténuse', valeur: h, unite: 'n', lignes: [['Côté adjacent', adj, 'n'], ['Côté opposé', opp, 'n'], ['Deuxième angle aigu, en degrés', 90 - v.angle, 'n'], ['Aire', adj * opp / 2, 'n'], ['Périmètre', adj + opp + h, 'n']] };
  },
  'ecran-diagonale-dimensions': v => {
    const [L, H] = String(v.format).split(':').map(Number), d = v.unite === 'pouces' ? v.diagonale * 2.54 : v.diagonale;
    if (!(d > 0) || !(L > 0) || !(H > 0)) return { titre: 'Diagonale à renseigner', valeur: null, unite: 't', lignes: [] };
    const k = Math.hypot(L, H), l = d * L / k, h = d * H / k;
    return { titre: 'Largeur en centimètres', valeur: l, unite: 'n', lignes: [['Hauteur en centimètres', h, 'n'], ['Surface en centimètres carrés', l * h, 'n'], ['Largeur en pouces', l / 2.54, 'n'], ['Hauteur en pouces', h / 2.54, 'n'], ['Diagonale en centimètres', d, 'n']] };
  },
};
calculs['tva-suisse'] = calculs['tva-belgique'] = calculs['tva-france'];
