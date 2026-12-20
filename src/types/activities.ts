export type ActivityCategoryId =
  | "water"
  | "nature"
  | "culture"
  | "food"
  | "adventure"
  | "relax"
  | "other";

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: ActivityCategoryId;
  image: string;
  trip: {
    slug: string;
    title: string;
    route: string;
    countryName: string;
    countryCode: string;
    days: number;
    nights: number;
  };
}
