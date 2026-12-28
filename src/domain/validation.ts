import { z } from "zod";
const amount = z.number().finite().positive();
const stamp = z.number().int().nonnegative();
const identity = z.object({ id: z.string().min(1), updated: stamp });
const settings = z.object({
  avatar: z.number().int().min(0).max(11).optional(),
  nickname: z.string().max(32).optional(),
  portrait: z
    .string()
    .max(14530)
    .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/)
    .optional(),
  income: amount,
  work: amount,
  expense: stamp.max(100),
  saving: stamp.max(100),
  days: stamp,
  updated: stamp,
  limits: z.record(z.string(), amount).optional(),
});
const quote = z.object({
  source: z.string().max(140),
  price: amount,
  at: stamp,
});
const tracking = z.object({
  links: z.array(z.string().max(2048)).max(4),
  history: z.array(quote).max(60),
  enabled: z.boolean(),
  checked: stamp,
});
const picture = z
  .string()
  .max(2048)
  .regex(
    /^https:\/\/(?:[\w-]+\.)*(?:hepsiburada\.net|dsmcdn\.com|trendyolcdn\.com|tycdn\.com|media-amazon\.com|ssl-images-amazon\.com|aaplimg\.com|storeimages\.cdn-apple\.com|apple\.com|cdn-apple\.com|hepsiburada\.com|trendyol\.com)\/[^\\\s]+$/i,
  );
const product = z.union([
  identity.extend({ status: z.literal("deleted") }),
  identity.extend({
    status: z.enum(["open", "bought", "saved"]),
    name: z.string(),
    rate: amount,
    price: amount,
    url: z.string().default(""),
    note: z.string().default(""),
    until: stamp.default(0),
    kind: z.enum(["head", "shoe", "bag", "box"]),
    reason: z
      .enum(["mood", "like", "sale", "bored", "reward", "need"])
      .nullish(),
    frozenAt: stamp.optional(),
    decidedAt: stamp.optional(),
    incomeBand: stamp.optional(),
    goalId: z.string().nullish(),
    photo: z
      .string()
      .max(14530)
      .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/)
      .or(picture)
      .optional(),
    funded: z.boolean().optional(),
    mood: z.enum(["happy", "calm", "tense", "sad"]).optional(),
    intent: z.enum(["want", "need"]).optional(),
    observedAt: stamp.optional(),
    barcode: z.string().optional(),
    tracking: tracking.optional(),
  }),
]);
const goal = z.union([
  identity.extend({ deleted: z.literal(true) }),
  identity.extend({
    name: z.string(),
    target: amount,
    actual: stamp,
    deleted: z.literal(false).optional(),
  }),
]);
export const recordsSchema = z.object({
  observations: z
    .array(
      z.object({
        url: z.string().max(2048),
        name: z.string().max(75),
        price: amount,
        at: stamp,
      }),
    )
    .max(50)
    .optional(),
  settings,
  products: z.record(z.string(), product),
  goals: z.record(z.string(), goal).default({}),
});
export const quoteSchema = z.object({
  image: picture.optional().catch(undefined),
  name: z.string().min(1).max(75),
  price: amount.lt(1e10),
});
