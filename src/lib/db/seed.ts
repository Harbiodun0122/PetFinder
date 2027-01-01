import type { Breed, Category, Gender, Pet, PublishState } from "../types";
import { slugify } from "../format";

/**
 * Sample data only. Photos are hot-linked from Wikimedia Commons (see /credits).
 * Replace both with your own stock and photographs before launch.
 */
export const commons = (file: string, width = 960) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;

export const PHOTOS = {
  golden: ["Golden Retriever 2020 2.jpg", "Johannnes89"],
  goldenSit: ["Golden Retriever 2020 3.jpg", "Johannnes89"],
  goldenLie: ["A Golden Retriever-9 (Barras).JPG", "Barras"],
  shepherd: ["20110425 German Shepherd Dog 8505.jpg", "Jakub Hałun"],
  shepherdPup: ["German Shepherd Dog, Puppy, 5 months, Portrait.jpg", "Kristjan S."],
  british: ["British Shorthair (4-28-2023).jpg", "George E. Koronaios"],
  britishKit: ["British Shorthair Cat (4160008702).jpg", "Martin Hedegaard"],
  persian: ["Persian Cat UK.jpg", "Si Griffiths"],
  mainecoon: ["Beautiful Maine Coon cat.jpg", "JoolzDenby"],
  dwarf: ["Netherland Dwarf rabbit.jpg", "DestinationFearFan"],
  lop: ["Holland lop rabbit.jpg", "Harold Cecchetti"],
  lopGrey: ["Grey Holland Lop rabbit.jpg", "Takkiln"],
  arabian: ["Arabian Horse (244439631).jpeg", "500px archive"],
  friesian: ["Freisian (2693598327).jpg", "Heather Moreton"],
  budgie: ["Budgerigar (Melopsittacus undulatus)-6.jpg", "Josh Berglund"],
  budgieBlue: ["Melopsittacus undulatus -blue -pet-8.jpg", "Anne Hornyak"],
  cockatiel: ["Cockatiel (Nymphicus hollandicus) -on stick-6a.jpg", "Janice Waltzer"],
  betta: ["DVJ Betta splendens 006.jpg", "Daniella Vereeken"],
  betta2: ["DVJ Betta splendens 009.jpg", "Daniella Vereeken"],
} as const;
export const photo = (key: keyof typeof PHOTOS, width?: number) => commons(PHOTOS[key][0], width);

const CATEGORIES: [string, keyof typeof PHOTOS, string, number, string[]][] = [
  ["Dogs", "golden", "Loyal, active companions for homes with time to give.", 1_500_000, ["German Shepherd", "Golden Retriever", "Labrador Retriever", "Rottweiler", "French Bulldog", "Poodle", "Siberian Husky", "Other breeds"]],
  ["Cats", "british", "Independent, affectionate and happy indoors.", 1_000_000, ["Persian", "British Shorthair", "Maine Coon", "Siamese", "Ragdoll", "Bengal", "Other breeds"]],
  ["Rabbits", "lopGrey", "Quiet, social animals that need room to hop.", 800_000, ["Netherland Dwarf", "Holland Lop", "Mini Rex", "Dutch Rabbit", "Lionhead", "Other breeds"]],
  ["Horses", "friesian", "For experienced owners with stabling and land.", 15_000_000, ["Arabian", "Thoroughbred", "Quarter Horse", "Friesian", "Appaloosa", "Other breeds"]],
  ["Birds", "cockatiel", "Bright, chatty pets that thrive on company.", 700_000, ["Parrot", "African Grey", "Budgerigar (Budgie)", "Cockatiel", "Lovebird", "Canary", "Other species"]],
  ["Fish", "betta", "Calm, colourful life for a well-kept tank or pond.", 500_000, ["Goldfish", "Betta Fish", "Guppy", "Koi", "Angelfish", "Neon Tetra", "Other species"]],
];

const CARE: Record<string, string> = {
  Dogs: "Two measured meals a day of age-appropriate food, with fresh water always available. Daily walks, play and basic training. Yearly vet check and regular parasite control.",
  Cats: "Complete cat food in small meals, fresh water away from the litter tray, and a scratching post. Clean litter daily. Long coats need brushing every day.",
  Rabbits: "Unlimited hay should make up most of the diet, with leafy greens and a small portion of pellets. Needs a large enclosure, daily exercise and shade from heat.",
  Horses: "Forage through the day, clean water, shelter and daily turnout. Hooves trimmed every 6 to 8 weeks, plus routine dental care, deworming and vaccinations.",
  Birds: "A quality seed or pellet mix with fresh vegetables. Provide the largest cage you can, several perches, toys and daily social time. Keep away from smoke and non-stick fumes.",
  Fish: "Set up and cycle the tank before the fish arrives. Feed small amounts once or twice a day and change part of the water weekly. Match temperature to the species.",
};

const AGE = (months: number) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - months); return d.toISOString().slice(0, 10); };

type Row = [name: string, category: string, breed: string, priceNaira: number, months: number, gender: Gender, photos: (keyof typeof PHOTOS)[], temperament: string, description: string, opts?: { featured?: boolean; sold?: boolean; state?: PublishState }];

const ROWS: Row[] = [
  ["Bella", "Dogs", "Golden Retriever", 450000, 5, "female", ["golden", "goldenSit", "goldenLie"], "Gentle, eager to please, good with children.", "Bella loves company and picks up commands quickly. A good first dog for a family with outdoor space.", { featured: true }],
  ["Rex", "Dogs", "German Shepherd", 380000, 5, "male", ["shepherdPup", "shepherd"], "Alert, confident and very trainable.", "Rex is curious and energetic. He needs an owner who will train him consistently and keep him busy.", { featured: true }],
  ["Luna", "Cats", "British Shorthair", 250000, 30, "female", ["british"], "Calm, quietly affectionate.", "Luna is an easy-going adult who likes a warm windowsill and a predictable home.", { featured: true }],
  ["Oliver", "Cats", "British Shorthair", 220000, 3, "male", ["britishKit"], "Playful and inquisitive.", "Oliver is a young kitten who is learning fast and enjoys gentle handling."],
  ["Nala", "Cats", "Persian", 300000, 14, "female", ["persian"], "Relaxed, prefers a quiet house.", "Nala has a long coat that needs daily brushing. She is happiest indoors."],
  ["Simba", "Cats", "Maine Coon", 420000, 10, "male", ["mainecoon"], "Friendly, talkative, enjoys being nearby.", "Simba will grow into a large cat. He gets on well with people."],
  ["Cocoa", "Rabbits", "Netherland Dwarf", 45000, 4, "female", ["dwarf"], "Shy at first, then curious.", "A small rabbit suited to patient owners who can give her daily time out of the enclosure.", { featured: true }],
  ["Biscuit", "Rabbits", "Holland Lop", 55000, 8, "male", ["lop", "lopGrey"], "Easy-going and food-motivated.", "Biscuit is litter-trained and comfortable being handled by calm adults."],
  ["Majesty", "Horses", "Friesian", 12500000, 72, "male", ["friesian"], "Steady, people-oriented.", "A trained riding horse for an experienced owner with stabling. Viewing is required before purchase.", { featured: true }],
  ["Amira", "Horses", "Arabian", 9800000, 60, "female", ["arabian"], "Spirited and intelligent.", "Amira suits a confident rider. Viewing is required before purchase."],
  ["Sunny", "Birds", "Budgerigar (Budgie)", 25000, 7, "male", ["budgie"], "Cheerful and vocal.", "Sunny enjoys company and is a good choice for a first bird.", { featured: true }],
  ["Skye", "Birds", "Budgerigar (Budgie)", 22000, 6, "female", ["budgieBlue"], "Active and social.", "Skye would do well alongside another budgie."],
  ["Peaches", "Birds", "Cockatiel", 85000, 11, "unknown", ["cockatiel"], "Gentle whistler that likes to perch nearby.", "Peaches is used to hands and enjoys quiet attention."],
  ["Ruby", "Fish", "Betta Fish", 8500, 6, "male", ["betta"], "Bold. Keep one male per tank.", "A halfmoon betta for a heated, filtered tank.", { featured: true }],
  ["Flare", "Fish", "Betta Fish", 9000, 7, "male", ["betta2"], "Active and inquisitive. Keep alone.", "A halfmoon betta with a full tail.", { sold: true }],
  // Held for review on purpose: see the note on African Greys in the README.
  ["Kiwi", "Birds", "African Grey", 0, 24, "unknown", [], "Not assessed.", "Example of a listing waiting for a permit check. It is not visible to customers.", { state: "in_review" }],
];

export function seedData(): { categories: Category[]; breeds: Breed[]; pets: Pet[] } {
  const categories: Category[] = [];
  const breeds: Breed[] = [];
  CATEGORIES.forEach(([name, image, description, deliveryFeeKobo, list], i) => {
    const slug = slugify(name);
    categories.push({ id: `cat-${slug}`, slug, name, description, image: photo(image), deliveryFee: deliveryFeeKobo, sortOrder: i });
    for (const b of list) breeds.push({ id: `breed-${slug}-${slugify(b)}`, categoryId: `cat-${slug}`, name: b });
  });
  const pets: Pet[] = ROWS.map(([name, cat, breed, naira, months, gender, photos, temperament, description, o = {}], i) => {
    const slug = slugify(cat);
    const createdAt = new Date(Date.UTC(2026, 11, 30) - i * 36e5 * 20).toISOString();
    const state = o.state ?? "published";
    const vaccinated = cat === "Dogs" || cat === "Cats" || cat === "Horses";
    return {
      id: `pet-${slugify(name)}`, slug: `${slugify(name)}-${slugify(breed)}`, name, categoryId: `cat-${slug}`, breedId: `breed-${slug}-${slugify(breed)}`,
      price: naira * 100, birthDate: AGE(months), gender, location: "Lagos", description, temperament,
      health: state === "published" ? "Sample text: replace with the findings and date of this animal's latest health check." : "",
      vaccination: vaccinated ? "Sample text: list each vaccine and date, and attach the vet card at handover." : "",
      care: CARE[cat], notes: cat === "Horses" ? "Horse transport is arranged after payment. Please view the horse first." : "",
      images: photos.map((p) => photo(p, 1280)), featured: !!o.featured,
      status: o.sold ? "sold" : "available", publishState: state, reviewedAt: state === "published" ? createdAt : null,
      reservedOrderId: null, reservedUntil: null, createdAt,
    };
  });
  return { categories, breeds, pets };
}
