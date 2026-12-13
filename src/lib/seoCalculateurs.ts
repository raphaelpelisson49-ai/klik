import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const URL_CALCULATEURS = `${SITE_URL}/fr/calculateurs`;

/** Pages uniquement en français : canonical propre et pas de hreflang vers des pages inexistantes. */
export function metaCalculateur(chemin: string, titre: string, description: string): Metadata {
  const url = `${URL_CALCULATEURS}${chemin}`;
  const title = `${titre} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, locale: "fr_FR", type: "website", images: [{ url: "/fr/opengraph-image", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}
