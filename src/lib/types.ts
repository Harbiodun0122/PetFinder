export type Gender = "male" | "female" | "unknown";
export type PublishState = "draft" | "in_review" | "published";
export type StockStatus = "available" | "sold";
export type Availability = "available" | "reserved" | "sold";

export interface Category {
  id: string; slug: string; name: string; description: string; image: string;
  /** Home delivery fee in minor units (kobo). */
  deliveryFee: number; sortOrder: number;
}
export interface Breed { id: string; categoryId: string; name: string }

export interface Pet {
  id: string; slug: string; name: string; categoryId: string; breedId: string;
  /** Minor units (kobo). */
  price: number;
  /** YYYY-MM-DD, so the age shown stays correct over time. */
  birthDate: string;
  gender: Gender; location: string; description: string; temperament: string;
  health: string; vaccination: string; care: string; notes: string;
  images: string[]; featured: boolean;
  status: StockStatus; publishState: PublishState; reviewedAt: string | null;
  reservedOrderId: string | null; reservedUntil: string | null;
  createdAt: string;
}
/** A pet joined with its category and breed names. */
export interface PetView extends Pet {
  categoryName: string; categorySlug: string; breedName: string; availability: Availability;
}

export type PaymentStatus = "unpaid" | "paid" | "failed" | "cancelled" | "review";
export type Fulfilment = "awaiting_payment" | "processing" | "ready" | "out_for_delivery" | "completed" | "cancelled";
export type DeliveryMethod = "delivery" | "collection";

export interface Customer { fullName: string; email: string; phone: string; address: string; city: string; state: string }
export interface OrderItem { petId: string; name: string; breed: string; price: number; image: string }
export interface Order {
  id: string; reference: string; accessToken: string;
  customer: Customer; instructions: string; method: DeliveryMethod;
  items: OrderItem[]; subtotal: number; deliveryFee: number; total: number; currency: string;
  paymentStatus: PaymentStatus; fulfilment: Fulfilment;
  provider: string | null; attempts: string[]; paidReference: string | null;
  amountPaid: number; paidAt: string | null;
  history: { at: string; note: string }[];
  createdAt: string;
  /** False until someone opens it in the admin panel. */
  adminSeen: boolean;
}
export interface Account { id: string; email: string; fullName: string; passwordHash: string; createdAt: string }
export interface Message { id: string; name: string; email: string; phone: string; body: string; petName: string; createdAt: string; adminSeen: boolean }
