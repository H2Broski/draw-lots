import { z } from "zod";

export const privacyModes = ["secret", "organizer_visible"] as const;
export type PrivacyMode = (typeof privacyModes)[number];

export const createEventSchema = z.object({
  name: z.string().trim().min(1, "Event name is required").max(120),
  eventDate: z.string().trim().max(40).optional().or(z.literal("")),
  budgetAmount: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0), {
      message: "Budget must be a non-negative number",
    }),
  currency: z.string().trim().min(1).max(10).default("USD"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  privacyMode: z.enum(privacyModes).default("secret"),
  organizerEmail: z
    .string()
    .trim()
    .email("Invalid email")
    .max(200)
    .optional()
    .or(z.literal("")),
});

export const updateEventSchema = createEventSchema;

export const participantSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  contactEmail: z
    .string()
    .trim()
    .email("Invalid email")
    .max(200)
    .optional()
    .or(z.literal("")),
  wishlist: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const bulkParticipantsSchema = z.object({
  names: z.string().trim().min(1, "Add at least one name").max(10000),
});

export const exclusionSchema = z.object({
  giverId: z.string().uuid(),
  blockedId: z.string().uuid(),
});

export const drawSchema = z.object({
  force: z.boolean().optional().default(false),
});

export const wishlistSchema = z.object({
  wishlist: z.string().trim().max(2000),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type ParticipantInput = z.infer<typeof participantSchema>;
