import { z } from "zod";
import { cartLineSchema } from "./cart-types";
import { SHIP_COUNTRIES } from "./site";

export const checkoutSchema = z.object({
  lines: z.array(cartLineSchema).min(1).max(30),
  customer: z.object({
    name: z.string().trim().min(2, "Please enter your full name").max(80),
    phone: z.string().trim().regex(/^\+?[\d\s-]{8,18}$/, "Enter a valid mobile number"),
    email: z.string().trim().email("Enter a valid email").max(120),
  }),
  address: z.object({
    line1: z.string().trim().min(4, "Enter your address").max(160),
    line2: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2, "Enter your city").max(60),
    state: z.string().trim().max(60).default(""),
    pincode: z.string().trim().max(12),
    country: z.enum(SHIP_COUNTRIES).default("India"),
  }).superRefine((a, ctx) => {
    if (a.country === "India") {
      if (a.state.length < 2) ctx.addIssue({ code: "custom", path: ["state"], message: "Select your state" });
      if (!/^\d{6}$/.test(a.pincode)) ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter a valid 6-digit PIN code" });
    } else if (!/^[A-Za-z0-9 -]{3,12}$/.test(a.pincode)) {
      ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter a valid postal code" });
    }
  }),
  notes: z.string().trim().max(500).optional(),
  marketingOptIn: z.boolean().optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
