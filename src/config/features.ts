export interface FeatureFlags {
  hotels: boolean;
  transfers: boolean;
  experiences: boolean;
}

export const features: FeatureFlags = {
  hotels: false,
  transfers: false,
  experiences: false,
};
