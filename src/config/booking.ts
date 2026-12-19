export const MAX_ADULTS = 9;
export const MAX_CHILDREN = 8;
export const MAX_TRAVELLERS = 9;
export const ADULT_MIN_AGE = 12;
export const MAX_SPECIAL_REQUESTS = 500;

export type TravellerKind = "ADULT" | "CHILD";

export function travellerKindForAge(age: number): TravellerKind {
  return age < ADULT_MIN_AGE ? "CHILD" : "ADULT";
}
