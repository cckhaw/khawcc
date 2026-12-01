import type { MetadataRoute } from "next";
import { getChapters, getExperiences, getProfile, getProjects } from "@/lib/data";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [profile, chapters, projects, experiences] = await Promise.all([getProfile(), getChapters(), getProjects(), getExperiences()]); // drafts are excluded
  // Each page's "last modified" is the newest change among the content it shows (not just the profile record).
  const newest = (...dates: (Date | undefined)[]) => dates.reduce<Date | undefined>((m, d) => (d && (!m || d > m) ? d : m), undefined);
  const latest = (rows: { updatedAt: Date }[]) => newest(...rows.map((r) => r.updatedAt));
  const profileAt = profile.updatedAt;
  const cvAt = newest(profileAt, latest(experiences));
  const projectsAt = newest(profileAt, latest(projects));
  const bookAt = newest(latest(chapters)) ?? profileAt;
  return [
    { url: absoluteUrl("/"), lastModified: newest(cvAt, projectsAt, bookAt), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/cv"), lastModified: cvAt, changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/projects"), lastModified: projectsAt, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/book"), lastModified: bookAt, changeFrequency: "weekly", priority: 0.8 },
    ...chapters.map((c) => ({
      url: absoluteUrl(`/book/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
