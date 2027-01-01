import type { Metadata } from "next";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = { title: "Terms and Conditions" };
export default function Terms() {
  return <Prose draft title="Terms and Conditions" intro="The terms that apply when you buy a pet from us." sections={[
    ["Availability", "Each listing is one animal. It is held for 30 minutes while you pay and sold once payment is verified."],
    ["Your commitment", "You confirm you are an adult, can care for the animal properly, and are allowed to keep it where you live."],
    ["Viewing and handover", "Please view large animals, including horses, before buying. Check your pet's condition and records at handover."],
    ["Health", "We share the health information we hold. Arrange your own vet check soon after handover and tell us promptly about any concern."],
    ["Refunds and returns", "State your policy here, including what happens if an animal can't be delivered or is unwell on arrival."],
    ["Delivery", "Delivery areas, times and fees are confirmed at checkout and by phone."],
  ]} />;
}
