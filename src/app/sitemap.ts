import type { MetadataRoute } from "next";
import { loadOffersCatalog } from "@/lib/catalog";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://zerocatch.vercel.app"
).replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const catalog = loadOffersCatalog();
  const catalogDate = catalog.generatedAt
    ? new Date(catalog.generatedAt)
    : new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: catalogDate,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/check`,
      lastModified: catalogDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const offerRoutes: MetadataRoute.Sitemap = catalog.offers.map((offer) => ({
    url: `${SITE_URL}/offers/${offer.slug}`,
    lastModified: offer.lastVerifiedAt
      ? new Date(offer.lastVerifiedAt)
      : catalogDate,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...offerRoutes];
}
