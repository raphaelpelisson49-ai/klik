"use client";

import { useState } from "react";
import { calculs, type Unite } from "@/calculateurs/calculs";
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
const SUFFIXE = { p: "%", n: "", ans: "ans", h: "h" };
const CADRE =
  "w-full rounded-lg border border-piedra/60 bg-noir font-sans text-base text-ivoire focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-champagne";

function format(x: number | null, u: Unite, devise: string) {
  if (x === null || !Number.isFinite(x)) return "—";
  const l = LOCALE_DEVISE[devise] ?? "fr-FR";
  if (u === "m") return new Intl.NumberFormat(l, { style: "currency", currency: devise }).format(x);
  return new Intl.NumberFormat(l, { maximumFractionDigits: 2 }).format(x) + (u === "p" ? " %" : "");
}

function estValide(c: Champ, brut: string) {
  if (c.o) return true;
  const x = Number(brut);
  return brut.trim() !== "" && Number.isFinite(x) && x >= (c.min ?? 0) && x <= (c.max ?? Infinity);
}

export function Calculateur({ slug, champs, devise: fixe }: { slug: string; champs: Champ[]; devise?: string }) {
  const [saisie, setSaisie] = useState<Record<string, string>>(() =>
    Object.fromEntries(champs.map((c) => [c.id, String(c.d)]))
  );
  const [devise, setDevise] = useState(fixe ?? "EUR");
  const changer = (id: string, v: string) => setSaisie((s) => ({ ...s, [id]: v }));

  const valide = champs.every((c) => estValide(c, saisie[c.id]));
  const r = valide
    ? calculs[slug](Object.fromEntries(champs.map((c) => [c.id, c.o ? saisie[c.id] : Number(saisie[c.id])])))
    : null;

  return (
    <div className="grid overflow-hidden rounded-3xl border border-champagne/15 bg-grafito md:grid-cols-2">
      <div className="space-y-5 p-6 sm:p-9">
        {champs.map((c) => {
          const ok = estValide(c, saisie[c.id]);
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
              ) : (
                <div className={`${CADRE} flex items-center`}>
                  <input
                    id={c.id}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={c.min}
                    max={c.max}
                    value={saisie[c.id]}
                    aria-invalid={!ok}
                    aria-describedby={ok ? undefined : `${c.id}-erreur`}
                    onChange={(e) => changer(c.id, e.target.value)}
                    className="min-h-12 min-w-0 flex-1 bg-transparent px-3 outline-none"
                  />
                  <span className="pr-3 text-sm text-piedra">{c.u === "m" ? devise : SUFFIXE[c.u ?? "n"]}</span>
                </div>
              )}
              {!ok && (
                <p id={`${c.id}-erreur`} className="mt-1.5 font-sans text-sm text-ivoire">
                  {c.max !== undefined ? `Entrez un nombre entre ${c.min ?? 0} et ${c.max}.` : `Entrez un nombre à partir de ${String(c.min ?? 0).replace(".", ",")}.`}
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
        <p className="mt-2 break-words font-serif text-4xl font-semibold tabular-nums text-champagne sm:text-5xl">
          {r ? format(r.valeur, r.unite, devise) : "—"}
        </p>
        <dl className="mt-8">
          {r?.lignes.map(([l, v, u]) => (
            <div key={l} className="flex items-baseline justify-between gap-4 border-t border-ivoire/15 py-3 font-sans text-sm">
              <dt className="text-ivoire/80">{l}</dt>
              <dd className="whitespace-nowrap font-medium tabular-nums text-ivoire">{format(v, u, devise)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
