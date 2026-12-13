import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { LOCALES } from "@/i18n/locales";
import { catalogue } from "@/calculateurs/catalogue";
import { slugFor, type Route } from "@/i18n/routes";

const CONTENT_ROUTES: Route[] = ["a-propos", "guide-appels-manques", "guide-avis-google", "agence-marketing-ia-angers", "guide-relance-devis", "services"];
const PAGES: (Route | "")[] = ["", "calculadora", "contacto", ...CONTENT_ROUTES, "aviso-legal", "privacidad", "cookies"];

// Sin lastmod: con la fecha del build todas las páginas parecían cambiar en cada despliegue,
// y Google deja de fiarse de un lastmod que no es real.
export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const route of PAGES) {
    const languages = Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}${slugFor(l, route)}`]));

    for (const locale of LOCALES) {
      entries.push({
        url: `${SITE_URL}/${locale}${slugFor(locale, route)}`,
        changeFrequency: route === "" ? "weekly" : "monthly",
        priority: route === "" ? 1 : route === "calculadora" ? 0.9 : CONTENT_ROUTES.includes(route as Route) ? 0.8 : 0.5,
        alternates: { languages },
      });
    }
  }

  // Solo en francés: sin versiones en otros idiomas, sin hreflang.
  for (const path of ["", ...Object.keys(catalogue).map((s) => `/${s}`)]) {
    entries.push({ url: `${SITE_URL}/fr/calculateurs${path}`, changeFrequency: "monthly", priority: path ? 0.7 : 0.8 });
  }

  return entries;
}
