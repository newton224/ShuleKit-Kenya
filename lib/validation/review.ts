import { z } from "zod";

export const reviewSchema = z.object({
  resourceId: z.uuid(),
  rating: z
    .string()
    .transform(Number)
    .refine((n) => Number.isInteger(n) && n >= 1 && n <= 5, "Choose a rating from 1 to 5 stars"),
  comment: z
    .string()
    .trim()
    .max(1000, "Please keep your review under 1,000 characters")
    .transform((v) => v || null),
});
