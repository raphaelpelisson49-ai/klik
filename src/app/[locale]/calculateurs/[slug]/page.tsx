import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Calculateur } from "@/components/Calculateur";
import { catalogue, verifieLe } from "@/calculateurs/catalogue";
import { localHref } from "@/i18n/routes";
import { metaCalculateur, URL_CALCULATEURS } from "@/lib/seoCalculateurs";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { typo } from "@/lib/typoFr";

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(catalogue).map((slug) => ({ locale: "fr", slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/calculateurs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = Object.hasOwn(catalogue, slug) ? catalogue[slug] : null;
  return c ? metaCalculateur(`/${slug}`, c.titre, c.desc) : {};
}

const GENERAUX = ["Dates et durées", "Calculs rapides", "Maison et vie pratique", "Maths"];
const H2 = "font-serif text-2xl font-semibold text-ivoire";
const LIEN = "text-champagne underline decoration-champagne/40 underline-offset-4 hover:decoration-champagne";

export default async function CalculateurPage({ params }: PageProps<"/[locale]/calculateurs/[slug]">) {
  const { locale, slug } = await params;
  if (locale !== "fr" || !Object.hasOwn(catalogue, slug)) notFound();
  const c = catalogue[slug];
  const pro = c.theme === "Entreprise" || c.theme === "Impôts et taxes";
  const sante = c.theme === "Santé et sport";
  const voisins = Object.entries(catalogue)
    .filter(([s]) => s !== slug)
    .sort(([, a], [, b]) => Number(b.theme === c.theme) - Number(a.theme === c.theme))
    .slice(0, 4);
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(verifieLe));

  const json = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/fr` },
          { "@type": "ListItem", position: 2, name: "Calculateurs", item: URL_CALCULATEURS },
          { "@type": "ListItem", position: 3, name: c.titre, item: `${URL_CALCULATEURS}/${slug}` },
        ],
      },
      {
        "@type": "WebApplication",
        name: c.titre,
        description: c.desc,
        url: `${URL_CALCULATEURS}/${slug}`,
        applicationCategory: sante ? "HealthApplication" : GENERAUX.includes(c.theme) ? "UtilitiesApplication" : "FinanceApplication",
        operatingSystem: "Web",
        inLanguage: "fr",
        isAccessibleForFree: true,
        publisher: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/fr` },
      },
    ],
  };

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader locale="fr" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-20 pt-10 sm:pt-14">
        <nav aria-label="Fil d'Ariane" className="font-sans text-sm text-piedra">
          <Link href="/fr/calculateurs" className={LIEN}>Calculateurs</Link>
          <span aria-hidden> / </span>
          {typo(c.titre)}
        </nav>
        <h1 className="mt-5 max-w-3xl text-balance font-serif text-3xl font-semibold leading-tight text-ivoire sm:text-5xl">{typo(c.h1)}</h1>
        <p className="mb-9 mt-4 max-w-2xl font-sans text-[15.5px] leading-relaxed text-ivoire/75 sm:text-lg">{typo(c.desc)}</p>

        <Calculateur slug={slug} champs={c.champs} devise={c.devise} />

        <article className="mt-14 max-w-2xl space-y-11 font-sans text-[15.5px] leading-relaxed text-ivoire/80">
          {c.texte.map(([t, p]) => (
            <section key={t}>
              <h2 className={H2}>{typo(t)}</h2>
              <p className="mt-3">{typo(p)}</p>
            </section>
          ))}
          <section>
            <h2 className={H2}>Questions fréquentes</h2>
            {c.faq.map(([q, r]) => (
              <div key={q} className="mt-4">
                <h3 className="font-medium text-ivoire">{typo(q)}</h3>
                <p className="mt-1">{typo(r)}</p>
              </div>
            ))}
          </section>
          <section>
            <h2 className={H2}>Sources et vérification</h2>
            {c.sources.length ? (
              <ul className="mt-3 space-y-1">
                {c.sources.map(([t, u]) => (
                  <li key={u}><a href={u} rel="noopener" className={LIEN}>{typo(t)}</a></li>
                ))}
              </ul>
            ) : (
              <p className="mt-3">{sante ? "Ce calcul repose sur une formule d'estimation courante. Le résultat réel varie d'une personne à l'autre." : "Ce calcul repose sur une formule mathématique, sans donnée réglementaire."}</p>
            )}
            <p className="mt-3 text-sm text-piedra">
              {typo(`Dernière vérification : ${date}.`)} Résultat indicatif, qui ne remplace pas {sante ? "un avis médical" : "un conseil financier, fiscal ou juridique"}.
            </p>
          </section>
          <section>
            <h2 className={H2}>À calculer ensuite</h2>
            <ul className="mt-3 space-y-2">
              {voisins.map(([s, v]) => (
                <li key={s}><Link href={`/fr/calculateurs/${s}`} className={LIEN}>{typo(v.titre)}</Link></li>
              ))}
            </ul>
          </section>
        </article>

        {pro && (
          <aside className="mt-16 rounded-3xl border border-champagne/20 bg-grafito p-8 sm:p-10">
            <h2 className={H2}>Et combien vous coûtent les appels manqués{" "}?</h2>
            <p className="mt-3 max-w-xl font-sans text-[15.5px] leading-relaxed text-ivoire/80">
              klik aide les entreprises à récupérer les rendez-vous perdus. Estimez l&apos;effet sur votre chiffre d&apos;affaires.
            </p>
            <Link href={localHref("fr", "/calculadora")} className="mt-6 inline-block rounded-full bg-champagne px-6 py-3 font-sans text-sm font-medium text-noir transition-colors hover:bg-ivoire">
              Estimer mes rendez-vous perdus
            </Link>
          </aside>
        )}
      </main>
      <SiteFooter locale="fr" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
    </div>
  );
}
