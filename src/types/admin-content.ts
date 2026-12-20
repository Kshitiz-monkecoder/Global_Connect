export interface AdminOfferRow {
  id: string;
  kind: "OFFER" | "DEAL";
  title: string;
  subtitle: string | null;
  image: string;
  tripId: string | null;
  tripTitle: string | null;
  priceInr: number | null;
  priceJpy: number | null;
  badge: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminFaqRow {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminTripOption {
  id: string;
  title: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}
