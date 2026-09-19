export type NavLink = {
  label: string;
  href: string;
};

export type TrustPoint = {
  id: string;
  title: string;
  description: string;
  icon: string; // lucide-react icon name
};

export type AuthFeature = {
  id: string;
  title: string;
  description: string;
  icon: string; // lucide-react icon name
  color: string; // tailwind text colour class
};

export type ContactFeature = {
  id: string;
  title: string;
  description: string;
  icon: string; // lucide-react icon name
};

export type LiveRegion = {
  id: string;
  label: string;
  live: boolean;
  /** marker position as a percentage of the map box */
  x: number;
  y: number;
  /** where the label pill sits relative to the marker dot */
  placement: "top" | "bottom" | "left" | "right";
};

export type HelpTopic = {
  id: string;
  title: string;
  icon: string; // lucide-react icon name
  accent: string; // hex colour for the icon
  soft: string; // hex colour for the icon tile background
};

export type CountryOption = {
  id: string;
  title: string;
  detail: string;
  icon: string; // lucide-react icon name
};

export type CountrySupport = {
  id: string;
  country: string;
  code: string;
  live: boolean;
  description: string;
  options: CountryOption[];
  action: string;
  accent: string; // hex colour theming the card
};

export type HelpStat = {
  id: string;
  value: string;
  label: string;
  icon: string; // lucide-react icon name
};

export type ToursCategory = {
  id: string;
  label: string;
  icon: string; // lucide-react icon name
  accent: string; // hex icon colour
  soft: string; // hex tile background
};

export type TourInclusion = {
  icon: string; // lucide-react icon name
  label: string;
};

/** The subset of fields PackageCard needs, shared by every package listing. */
export type PackageCardData = {
  id: string;
  title: string;
  route: string;
  image: string;
  duration: string;
  rating: number;
  reviewCount: string;
  price: string;
  originalPrice: string;
  discountPercent: number;
};

export type TourPackage = {
  id: string;
  title: string;
  route: string;
  image: string;
  duration: string;
  rating: number;
  reviewCount: string;
  price: string;
  originalPrice: string;
  discountPercent: number;
  badge: { label: string; accent: string };
  inclusions: TourInclusion[];
};

export type TourFilterControl =
  | { kind: "search"; placeholder: string }
  | { kind: "select"; value: string; options: string[] }
  | {
      kind: "checkboxes";
      options: { id: string; label: string; checked?: boolean }[];
    }
  | {
      kind: "range";
      min: number;
      max: number;
      step: number;
      value: number;
      minLabel: string;
      maxLabel: string;
    };

export type TourFilterGroup = {
  id: string;
  label: string;
  controls: TourFilterControl[];
};

export type PackageScope = "international" | "domestic";

/** The attributes a holiday package is filtered by on the listing page. */
export type TourPackageFacets = {
  scope: PackageScope;
  region: string;
  themes: string[];
  months: string[];
  nights: number;
  offers: string[];
};

export type PackageFilterState = {
  search: string;
  scope: string[];
  region: string;
  budgets: string[];
  maxPrice: number;
  duration: string;
  month: string;
  theme: string;
  rating: string;
  offers: string[];
};

export type TourTheme = {
  id: string;
  label: string;
  tourCount: number;
  image: string;
};

/**
 * The regions we cover, kept in sync with `liveRegions` so the destination
 * listing and the coverage map share one vocabulary.
 */
export type DestinationRegion =
  | "India"
  | "Europe"
  | "Dubai & UAE"
  | "Southeast Asia"
  | "USA & Canada"
  | "South Africa"
  | "Australia & NZ";

export type Destination = {
  id: string;
  name: string;
  region: DestinationRegion;
  tourCount: number;
  image: string;
};

export type ExperienceType =
  | "Adventure"
  | "Beach & Islands"
  | "Wildlife & Safari"
  | "Cruise & Sailing"
  | "Culinary"
  | "Culture & Heritage"
  | "Wellness"
  | "Nightlife & Shows"
  | "Rail & Road";

export type Experience = {
  id: string;
  title: string;
  destination: string;
  type: ExperienceType;
  duration: string;
  groupSize: string;
  price: string;
  originalPrice: string;
  discountPercent: number;
  rating: number;
  reviewCount: string;
  image: string;
  featured?: boolean;
};

export type ExperienceTypeFilter = {
  id: ExperienceType | "all";
  label: string;
  icon: string; // lucide-react icon name
  accent: string; // hex icon/badge colour
  soft: string; // hex tile background
};

export type FeaturedDeal = {
  badge: string;
  title: string;
  subtitle: string;
  departureDates: string;
  price: string;
  duration: string;
  amenities: { icon: string; label: string }[];
  image: string;
};

export type TravelOffer = {
  id: string;
  title: string;
  location: string;
  price: string;
  image: string;
};

export type FooterLinkGroup = {
  title: string;
  links: { label: string; href: string }[];
};

export type PackageFilterId =
  | "all"
  | "international"
  | "domestic"
  | "short-trips"
  | "honeymoon"
  | "family"
  | "group-tours";

export type PackageFilter = {
  id: PackageFilterId;
  label: string;
  icon: string;
};

export type PackageFeatureBadge = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  accent: string;
};

export type PackageItem = {
  id: string;
  title: string;
  route: string;
  image: string;
  duration: string;
  rating: number;
  reviewCount: string;
  price: string;
  originalPrice: string;
  discountPercent: number;
  categories: PackageFilterId[];
};

export type FeaturedPackageBanner = {
  id: string;
  title: string;
  route: string;
  image: string;
  rating: number;
  reviewCount: string;
  duration: string;
  countries: number;
  cities: number;
  price: string;
};

export type WhyBookPoint = {
  id: string;
  text: string;
  icon: string;
};

export type PackageTrustPoint = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

export type PackagePageContent = {
  breadcrumbLabel: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
};

export type TourCrumb = {
  label: string;
  href?: string;
};

export type TourFact = {
  icon: string; // lucide-react icon name
  label: string;
};

export type TourHighlight = {
  icon: string; // lucide-react icon name
  label: string;
};

export type TourDay = {
  id: string;
  day: string;
  title: string;
  description: string;
  overnight?: string;
  image: string;
};

export type TourMedia = {
  id: string;
  image: string;
  isVideo?: boolean;
};

export type TourReview = {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  date: string;
  text: string;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
};

export type UnderConstructionPage = {
  title: string;
  joke: string;
};

export type TourDetail = {
  heroBadge: string;
  heroTitle: string;
  flag: string;
  bookedLabel: string;
  breadcrumb: TourCrumb[];
  facts: TourFact[];
  heroMedia: TourMedia[];
  aboutHeading: string;
  about: string;
  highlights: TourHighlight[];
  itinerary: TourDay[];
  offerLabel: string;
  offerCountdown: { hours: string; minutes: string; seconds: string };
  perPersonLabel: string;
  travelDates: string;
  travelers: string;
  inclusions: string[];
  exclusions: string[];
  gallery: string[];
  reviewSummary: { rating: number; reviewCount: string };
  reviews: TourReview[];
  faqs: Faq[];
  needHelp: {
    title: string;
    subtitle: string;
    phone: string;
    hours: string;
    image: string;
  };
};
