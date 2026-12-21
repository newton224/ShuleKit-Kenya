import { z } from "zod";
import { normalizeKenyanPhone } from "@/lib/phone";

const resourceIds = z
  .array(z.uuid("Invalid item in your cart"))
  .min(1, "Your cart is empty")
  .max(20, "You can check out up to 20 items at a time");

export const quoteSchema = z.object({ resourceIds });

export const checkoutSchema = z.object({
  resourceIds,
  // Only needed for paid carts; the database re-validates the format.
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/** Returns the normalised 2547XXXXXXXX number, or null if the input is not a Kenyan mobile number. */
export function parseCheckoutPhone(input: string | undefined): string | null {
  return input ? normalizeKenyanPhone(input) : null;
}
