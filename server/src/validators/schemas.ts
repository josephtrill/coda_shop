import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name'),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const demoSchema = z.object({ role: z.enum(['customer', 'admin']) });

export const checkoutSchema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), qty: z.number().int().min(1).max(99) })).min(1),
  discountCode: z.string().trim().toUpperCase().optional(),
  // Needed only when the shopper is not signed in.
  guest: z.object({ name: z.string().trim().min(1), email: z.string().trim().toLowerCase().email() }).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(1),
  format: z.string().trim().min(1),
  kind: z.enum(['vinyl', 'cd', 'digital', 'cassette', 'merch']),
  priceCents: z.number().int().min(0),
  stock: z.number().int().min(0).nullable(), // null = digital, never runs out
});

// Product forms are sent as multipart (so a photo can ride along), which means every field arrives as text.
const kind = z.enum(['vinyl', 'cd', 'digital', 'cassette', 'merch']);
const priceCents = z.coerce.number().int().min(0, 'Enter a price');
// Empty text means "no stock count" (digital items never run out).
const stockText = z.string().trim().transform((v, ctx) => {
  if (v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) {
    ctx.addIssue({ code: 'custom', message: 'Stock must be a whole number, 0 or more' });
    return z.NEVER;
  }
  return n;
});

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name'),
    format: z.string().trim().min(1, 'Enter a format'),
    kind,
    priceCents,
    stock: stockText,
    removeImage: z.enum(['true', 'false']).optional(),
  })
  .refine((p) => p.kind === 'digital' || p.stock !== null, { message: 'Enter how many copies you have', path: ['stock'] });

export const restockSchema = z.object({ amount: z.number().int().min(1).max(10000) });

export const discountSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, 'Use 3–20 letters or numbers'),
    description: z.string().trim().min(1, 'Describe the discount'),
    percentOff: z.number().int().min(1).max(100).optional(),
    amountOffCents: z.number().int().min(1).optional(),
  })
  .refine((d) => (d.percentOff ? 1 : 0) + (d.amountOffCents ? 1 : 0) === 1, 'Set either a percent or an amount off');

export const discountToggleSchema = z.object({ active: z.boolean() });

export const storeSchema = z
  .object({
    storeName: z.string().trim().min(1),
    domain: z.string().trim().min(1),
    contactEmail: z.string().trim().email(),
    isOnline: z.boolean(),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  })
  .partial();
