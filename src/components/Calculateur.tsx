"use client";

import { useState, useSyncExternalStore } from "react";
import { calculs, depart, lire, type Unite } from "@/calculateurs/calculs";
import type { Champ } from "@/calculateurs/catalogue";

const DEVISES = [
  ["EUR", "Euro"],
  ["CHF", "Franc suisse"],
  ["CAD", "Dollar canadien"],
  ["MAD", "Dirham marocain"],
  ["TND", "Dinar tunisien"],
  ["XOF", "Franc CFA (Ouest)"],
  ["XAF", "Franc CFA (Centrale)"],
];
const LOCALE_DEVISE: Record<string, string> = { CHF: "fr-CH", CAD: "fr-CA" };
const SUFFIXE: Record<string, string> = { p: "%", n: "", ans: "ans", h: "h" };
const CADRE =
  "w-full rounded-lg border border-piedra/60 bg-noir font-sans text-base text-ivoire focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-champagne";

const TYPES: Record<string, string> = { date: "date", heure: "time", liste: "text" };

// Date du visiteur : vide pendant le rendu serveur, pour que la page statique ne contienne pas une date périmée.
const sansAbonnement = () => () => {};
const aujourdhui = () => new Intl.DateTimeFormat("fr-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function aide(c: Champ) {
  if (c.u === "date") return "Entrez une date complète.";
  if (c.u === "heure") return "Entrez une heure complète.";
  if (c.u === "liste") return "Entrez des nombres séparés par des espaces.";
  const nb = (x: number) => new Intl.NumberFormat("fr-FR").format(x);
  return c.max !== undefined ? `Entrez un nombre entre ${nb(c.min ?? 0)} et ${nb(c.max)}.` : `Entrez un nombre à partir de ${nb(c.min ?? 0)}.`;
}

function format(x: number | string | null, u: Unite, devise: string) {
  if (typeof x === "string") return x;
  if (x === null || !Number.isFinite(x)) return "—";
  if (u === "d") return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(x * 864e5);
  if (u === "hm" || u === "ms") {
    const t = Math.round(Math.abs(x)), a = Math.floor(t / 60), b = t % 60, signe = x < 0 ? "−" : "";
    return u === "hm" ? `${signe}${a} h ${String(b).padStart(2, "0")}` : a >= 60 ? `${signe}${Math.floor(a / 60)} h ${String(a % 60).padStart(2, "0")} min ${String(b).padStart(2, "0")} s` : `${signe}${a} min ${String(b).padStart(2, "0")} s`;
  }
  const l = LOCALE_DEVISE[devise] ?? "fr-FR";
  if (u === "m") return new Intl.NumberFormat(l, { style: "currency", currency: devise }).format(x);
  return new Intl.NumberFormat(l, { maximumFractionDigits: 2 }).format(x) + (u === "p" ? " %" : "");
}

function estValide(c: Champ, brut: string) {
  if (c.o || c.u === "texte") return true;
  if (c.u === "date") return /^\d{4}-\d{2}-\d{2}$/.test(brut) && Number.isFinite(lire(c, brut));
  if (c.u === "heure") return /^\d{2}:\d{2}/.test(brut);
  if (c.u === "liste") { const l = lire(c, brut) as number[]; return l.length > 0 && l.every(Number.isFinite); }
  const x = Number(brut);
  return brut.trim() !== "" && Number.isFinite(x) && x >= (c.min ?? 0) && x <= (c.max ?? Infinity);
}

export function Calculateur({ slug, champs, devise: fixe }: { slug: string; champs: Champ[]; devise?: string }) {
  const auj = useSyncExternalStore(sansAbonnement, aujourdhui, () => "");
  const [modifs, setModifs] = useState<Record<string, string>>({});
  const saisie: Record<string, string> = Object.fromEntries(champs.map((c) => [c.id, modifs[c.id] ?? depart(c, auj)]));
  const [devise, setDevise] = useState(fixe ?? "EUR");
  const changer = (id: string, v: string) => setModifs((s) => ({ ...s, [id]: v }));

  const valide = champs.every((c) => estValide(c, saisie[c.id]));
  const r = valide
    ? calculs[slug](Object.fromEntries(champs.map((c) => [c.id, lire(c, saisie[c.id])])))
    : null;

  return (
    <div className="grid overflow-hidden rounded-3xl border border-champagne/15 bg-grafito md:grid-cols-2">
      <div className="space-y-5 p-6 sm:p-9">
        {champs.map((c) => {
          const ok = estValide(c, saisie[c.id]) || (c.u === "date" && !auj);
          const autre = c.u ? TYPES[c.u] : undefined;
          return (
            <div key={c.id}>
              <label htmlFor={c.id} className="mb-1.5 block font-sans text-sm font-medium text-ivoire">
                {c.l}
              </label>
              {c.o ? (
                <select id={c.id} value={saisie[c.id]} onChange={(e) => changer(c.id, e.target.value)} className={`${CADRE} min-h-12 px-3`}>
                  {c.o.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : c.u === "texte" ? (
                <textarea id={c.id} rows={3} value={saisie[c.id]} onChange={(e) => changer(c.id, e.target.value)} className={`${CADRE} p-3`} />
              ) : (
                <div className={`${CADRE} flex items-center`}>
                  <input
                    id={c.id}
                    type={autre ?? "number"}
                    inputMode={autre ? undefined : "decimal"}
                    step={autre ? undefined : "any"}
                    min={autre ? undefined : c.min}
                    max={autre ? undefined : c.max}
                    value={saisie[c.id]}
                    aria-invalid={!ok}
                    aria-describedby={ok ? undefined : `${c.id}-erreur`}
                    onChange={(e) => changer(c.id, e.target.value)}
                    className="min-h-12 min-w-0 flex-1 bg-transparent px-3 outline-none"
                  />
                  <span className="pr-3 text-sm text-piedra">{c.u === "m" ? devise : (SUFFIXE[c.u ?? "n"] ?? "")}</span>
                </div>
              )}
              {!ok && (
                <p id={`${c.id}-erreur`} className="mt-1.5 font-sans text-sm text-ivoire">
                  {aide(c)}
                </p>
              )}
            </div>
          );
        })}
        {!fixe && champs.some((c) => c.u === "m") && (
          <div>
            <label htmlFor="devise" className="mb-1.5 block font-sans text-sm font-medium text-ivoire">
              Monnaie
            </label>
            <select id="devise" value={devise} onChange={(e) => setDevise(e.target.value)} className={`${CADRE} min-h-12 px-3`}>
              {DEVISES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="klik-dark klik-canvas min-w-0 p-6 sm:p-9" aria-live="polite">
        <p className="font-sans text-sm text-ivoire/80">{r ? r.titre : "Vérifiez les valeurs saisies"}</p>
        <p className={`mt-2 break-words font-serif font-semibold tabular-nums text-champagne ${r && (r.unite === "d" || r.unite === "t") ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl"}`}>
          {r ? format(r.valeur, r.unite, devise) : "—"}
        </p>
        <dl className="mt-8">
          {r?.lignes.map(([l, v, u]) => (
            <div key={l} className="flex items-baseline justify-between gap-4 border-t border-ivoire/15 py-3 font-sans text-sm">
              <dt className="text-ivoire/80">{l}</dt>
              <dd className="text-right font-medium tabular-nums text-ivoire">{format(v, u, devise)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
