import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy Policy" };
export default function Privacy() {
  const c = getConfig();
  return <Prose draft title="Privacy Policy" intro={`How ${c.name} handles your information, with the Nigeria Data Protection Act 2023 in mind.`} sections={[
    ["What we collect", "Your account name, email and a scrambled (hashed) password, plus your phone number, delivery address, order details and any message you send us."],
    ["Why", "To process and deliver orders, answer questions, and keep the records the law requires."],
    ["Payments", "Card and bank details are entered on our payment provider's page. We never receive or store them."],
    ["Sharing", "Only with the payment, email, hosting and delivery services needed to fulfil your order. We don't sell your information."],
    ["Cookies", "We use a cookie to keep you signed in, and one to keep staff signed in."],
    ["Your rights", `You can ask to see, correct or delete your information by writing to ${c.email}.`],
  ]} />;
}
