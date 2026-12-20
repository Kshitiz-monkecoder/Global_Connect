export interface FeatureFlags {
  hotels: boolean;
  transfers: boolean;
  experiences: boolean;
  addCountries: boolean;
}

export const features: FeatureFlags = {
  hotels: false,
  transfers: false,
  experiences: false,
  addCountries: false,
};
