import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { catalogue, THEMES } from "@/calculateurs/catalogue";
import { metaCalculateur } from "@/lib/seoCalculateurs";
import { typo } from "@/lib/typoFr";

const TITRE = "Calculateurs gratuits : TVA, marge, salaire, crédit";
const DESC = "Calculateurs gratuits et sans inscription pour l'entreprise, les taxes, le travail, le crédit et l'épargne en France, en Belgique et en Suisse.";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "fr" }];
}

export function generateMetadata(): Metadata {
  return metaCalculateur("", TITRE, DESC);
}

export default async function CalculateursPage({ params }: PageProps<"/[locale]/calculateurs">) {
  const { locale } = await params;
  if (locale !== "fr") notFound();

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader locale="fr" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-20 pt-14 sm:pt-20">
        <h1 className="max-w-2xl text-balance font-serif text-4xl font-semibold leading-tight text-ivoire sm:text-5xl">
          Faites le calcul avant de décider
        </h1>
        <p className="mt-5 max-w-xl font-sans text-[15.5px] leading-relaxed text-ivoire/75 sm:text-lg">
          {typo("Marge, TVA, cotisations, crédit : entrez vos chiffres, le résultat s'affiche tout de suite. Gratuit et sans inscription.")}
        </p>

        {THEMES.map((theme) => (
          <section key={theme} className="mt-14">
            <h2 className="font-serif text-2xl font-semibold text-ivoire">{theme}</h2>
            <ul className="mt-4 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(catalogue)
                .filter(([, c]) => c.theme === theme)
                .map(([slug, c]) => (
                  <li key={slug} className="border-t border-champagne/25">
                    <Link href={`/fr/calculateurs/${slug}`} className="group block py-4 font-sans">
                      <span className="font-medium text-ivoire underline-offset-4 group-hover:text-champagne group-hover:underline">{typo(c.titre)}</span>
                      <span className="mt-1 block text-sm leading-relaxed text-piedra">{typo(c.desc)}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}

        <section className="mt-16 max-w-2xl font-sans text-[15.5px] leading-relaxed text-ivoire/75">
          <h2 className="font-serif text-2xl font-semibold text-ivoire">Comment ces calculs sont vérifiés</h2>
          <p className="mt-4">Les règles propres à un pays viennent de sources officielles, citées sur chaque page. Les formules passent des tests automatiques avant publication. Les pages sont préparées avec l&apos;aide d&apos;une intelligence artificielle.</p>
          <p className="mt-4">
            Les valeurs que vous saisissez restent dans votre navigateur. Une erreur{" "}? Écrivez à{" "}
            <a href="mailto:klikia@klikagencies.com" className="text-champagne underline underline-offset-4">klikia@klikagencies.com</a>.
          </p>
        </section>
      </main>
      <SiteFooter locale="fr" />
    </div>
  );
}
