import { z } from "zod";
import { cartLineSchema } from "./cart-types";

export const checkoutSchema = z.object({
  lines: z.array(cartLineSchema).min(1).max(30),
  customer: z.object({
    name: z.string().trim().min(2, "Please enter your full name").max(80),
    phone: z.string().trim().min(10, "Enter a valid 10-digit mobile number").max(16),
    email: z.string().trim().email("Enter a valid email").max(120),
  }),
  address: z.object({
    line1: z.string().trim().min(4, "Enter your address").max(160),
    line2: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2, "Enter your city").max(60),
    state: z.string().trim().min(2, "Select your state").max(60),
    pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
    country: z.literal("India").default("India"),
  }),
  notes: z.string().trim().max(500).optional(),
  marketingOptIn: z.boolean().optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
