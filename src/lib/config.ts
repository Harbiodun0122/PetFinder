import "server-only";

const env = (k: string, d = "") => process.env[k]?.trim() || d;

/** Everything a business owner might want to change, read at request time. */
export function getConfig() {
  return {
    siteUrl: env("SITE_URL", "http://localhost:3000").replace(/\/$/, ""),
    name: env("STORE_NAME", "PetFinder"),
    currency: env("STORE_CURRENCY", "NGN"),
    locale: env("STORE_LOCALE", "en-NG"),
    email: env("CONTACT_EMAIL", "hello@petfinder.example"),
    phone: env("CONTACT_PHONE", "+234 800 000 0000"),
    address: env("CONTACT_ADDRESS", "Your shop address, Lagos, Nigeria"),
    hours: env("CONTACT_HOURS", "Monday to Saturday, 9am to 6pm"),
    social: {
      instagram: env("SOCIAL_INSTAGRAM", "https://instagram.com/"),
      facebook: env("SOCIAL_FACEBOOK", "https://facebook.com/"),
      x: env("SOCIAL_X", "https://x.com/"),
    },
    delivery: env("DELIVERY_ENABLED", "true") === "true",
    collection: env("COLLECTION_ENABLED", "true") === "true",
    collectionAddress: env("COLLECTION_ADDRESS", "Your collection point, Lagos"),
  };
}
export type StoreConfig = ReturnType<typeof getConfig>;

/** How long a pet is held while someone pays. */
export const HOLD_MINUTES = 30;
