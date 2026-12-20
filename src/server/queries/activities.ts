import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import type { ActivityCategoryId, ActivityItem } from "@/types/activities";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

const SAFE_ICONS = new Set([
  "Ship",
  "Mountain",
  "Landmark",
  "UtensilsCrossed",
  "Car",
  "Star",
  "Calendar",
  "MapPin",
  "Users",
  "Clock",
  "Award",
  "Tag",
  "Globe",
  "Headphones",
  "ShieldCheck",
]);

const CATEGORY_RULES: Array<{
  id: ActivityCategoryId;
  icon: string;
  pattern: RegExp;
}> = [
  {
    id: "water",
    icon: "Ship",
    pattern:
      /houseboat|backwater|boat|ship|cruise|beach|reef|snorkel|island|coast|harbour|bay|water|lake/i,
  },
  {
    id: "food",
    icon: "UtensilsCrossed",
    pattern:
      /food|cuisine|culinary|meal|dining|breakfast|dinner|spice|tea ceremony|cook|market tasting|street food/i,
  },
  {
    id: "culture",
    icon: "Landmark",
    pattern:
      /temple|shrine|fort|palace|heritage|landmark|castle|museum|walk|city tour|village|monastery|pagoda/i,
  },
  {
    id: "adventure",
    icon: "Car",
    pattern:
      /trek|hike|rail|train|drive|adventure|bike|pass|road|ropeway|cable|safari|ride|trail/i,
  },
  {
    id: "nature",
    icon: "Mountain",
    pattern:
      /mountain|tea plantation|garden|park|forest|wildlife|nature|hill|valley|viewpoint|blossom|river|sunset/i,
  },
  {
    id: "relax",
    icon: "Star",
    pattern: /spa|yoga|resort|onsen|free time|leisure|relax|pool/i,
  },
];

function classify(title: string, providedIcon: string): {
  category: ActivityCategoryId;
  icon: string;
} {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(title)) {
      return {
        category: rule.id,
        icon: SAFE_ICONS.has(providedIcon) ? providedIcon : rule.icon,
      };
    }
  }
  return {
    category: "other",
    icon: SAFE_ICONS.has(providedIcon) ? providedIcon : "Star",
  };
}

function extractActivityLabels(
  highlights: unknown,
  itinerary: unknown
): Array<{ label: string; icon: string }> {
  const results: Array<{ label: string; icon: string }> = [];
  if (Array.isArray(highlights)) {
    for (const item of highlights) {
      if (!isRecord(item)) continue;
      const label = typeof item.label === "string" ? item.label.trim() : "";
      if (!label) continue;
      results.push({
        label,
        icon: typeof item.icon === "string" ? item.icon : "Star",
      });
    }
  }
  if (results.length === 0 && Array.isArray(itinerary)) {
    for (const item of itinerary) {
      if (!isRecord(item)) continue;
      const title =
        typeof item.title === "string" ? item.title.trim() : "";
      if (title) results.push({ label: title, icon: "Star" });
      if (results.length >= 4) break;
    }
  }
  return results;
}

export async function getActivities(): Promise<ActivityItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const trips = await getPrisma().trip.findMany({
      where: {
        status: "PUBLISHED",
        country: { isActive: true },
      },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      select: {
        slug: true,
        title: true,
        route: true,
        summary: true,
        heroImage: true,
        gallery: true,
        nights: true,
        days: true,
        highlights: true,
        itinerary: true,
        country: { select: { name: true, code: true } },
      },
    });

    const activities: ActivityItem[] = [];
    for (const trip of trips) {
      const labels = extractActivityLabels(trip.highlights, trip.itinerary);
      const images = [
        trip.heroImage,
        ...trip.gallery.filter(
          (image) => image.trim() && image !== trip.heroImage
        ),
      ];
      labels.forEach((entry, index) => {
        const classified = classify(entry.label, entry.icon);
        activities.push({
          id: `${trip.slug}-${index + 1}`,
          title: entry.label,
          description: trip.summary,
          icon: classified.icon,
          category: classified.category,
          image: images[index % Math.max(1, images.length)] ?? trip.heroImage,
          trip: {
            slug: trip.slug,
            title: trip.title,
            route: trip.route,
            countryName: trip.country.name,
            countryCode: trip.country.code,
            days: trip.days,
            nights: trip.nights,
          },
        });
      });
    }
    return activities;
  } catch {
    return [];
  }
}
