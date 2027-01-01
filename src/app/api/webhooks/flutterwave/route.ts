import { handleWebhook } from "@/lib/webhook";
export const POST = (request: Request) => handleWebhook("flutterwave", request);
