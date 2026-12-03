import type { MetadataRoute } from "next";
import { categories, jokes } from "../lib/jokes";
import { siteUrl } from "../lib/site";

const absoluteUrl = (path: string) => new URL(path, siteUrl).toString();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/jokes"), changeFrequency: "daily", priority: 0.9 },
    ...categories.map((category) => ({
      url: absoluteUrl(`/jokes/${category.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...jokes.map((joke) => ({
      url: absoluteUrl(`/joke/${joke.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
