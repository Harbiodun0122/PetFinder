import "server-only";
import { confirmPayment } from "./orders";
import { providerByName } from "./payments";

export async function handleWebhook(name: "paystack" | "flutterwave", request: Request) {
  const provider = providerByName(name);
  if (!provider) return new Response("Not configured", { status: 404 });
  const event = provider.readWebhook(await request.text(), request.headers);
  if (!event) return new Response("Bad signature", { status: 401 });
  // An error here returns 500, so the provider tries again later.
  if (event.reference) await confirmPayment(event.reference);
  return Response.json({ received: true });
}
