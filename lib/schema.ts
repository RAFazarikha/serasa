import { z } from "zod";
import { isSafeText } from "@/lib/safety";

export const RELATIONSHIPS = ["pasangan", "gebetan", "teman", "keluarga", "umum"] as const;
export const CATEGORIES = ["receh", "deep", "nostalgia", "masa_depan", "dilema", "seru"] as const;

export type Relationship = (typeof RELATIONSHIPS)[number];
export type Category = (typeof CATEGORIES)[number];

export const relationshipSchema = z.enum(RELATIONSHIPS);
export const categorySchema = z.enum(CATEGORIES);
export const intensitySchema = z.number().int().min(1).max(5);

/** Baris di tabel `questions` (tanpa embedding). */
export type Question = {
  id: string;
  text: string;
  source: "seed" | "ai";
  relationship: Relationship;
  category: Category;
  intensity: number;
  tags: string[];
};

export const generateInputSchema = z.object({
  relationship: relationshipSchema,
  category: categorySchema.optional(),
  intensity: intensitySchema,
  context: z
    .string()
    .max(140)
    .transform((s) => s.replace(/[\r\n"“”`]+/g, " ").replace(/\s+/g, " ").trim())
    .refine(isSafeText, "Konteksnya nggak cocok.")
    .optional(),
  /** ID pertanyaan yang baru dilihat user (riwayat sesi), supaya tidak diulang. */
  exclude: z.array(z.uuid()).max(50).default([]),
});
export type GenerateInput = z.infer<typeof generateInputSchema>;

export type GenerateResponse = {
  question: Question;
  /** `ai` = baru dibuat AI, `bank` = diambil dari bank karena AI gagal/duplikat. */
  origin: "ai" | "bank";
};

export const seedItemSchema = z.object({
  text: z.string().trim().min(10).max(300),
  relationship: relationshipSchema,
  category: categorySchema,
  intensity: intensitySchema,
  tags: z.array(z.string().trim().min(1)).default([]),
});
export const seedFileSchema = z.array(seedItemSchema).min(1);

// ── Room (Fase 2) ─────────────────────────────────────────────
export const REACTION_EMOJIS = ["😂", "😍", "🥹", "🤔", "🔥", "😳"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export const MAX_ROOM_MEMBERS = 8;

export const roomCodeSchema = z
  .string()
  .regex(/^(?:[A-Za-z]{4}|[A-Za-z]{6})$/)
  .transform((s) => s.toUpperCase());

const memberNameSchema = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1).max(24))
  .refine(isSafeText, "Namanya nggak cocok.");

export const ROOM_MODES = ["ngobrol", "jodoh"] as const;
export type RoomMode = (typeof ROOM_MODES)[number];

export const createRoomSchema = z.object({
  name: memberNameSchema,
  mode: z.enum(ROOM_MODES).default("ngobrol"),
  relationship: relationshipSchema,
  category: categorySchema.optional(),
  intensity: intensitySchema,
});

export const joinRoomSchema = z.object({ name: memberNameSchema });

export const advanceSchema = z.object({
  token: z.uuid(),
  /** `next` = selesai menjawab, giliran pindah. `skip` = ganti pertanyaan, giliran tetap. */
  action: z.enum(["next", "skip", "reveal"]),
});

/** Mode jodoh: jawaban rahasia singkat, dibuka bareng. */
export const answerSchema = z.object({
  token: z.uuid(),
  questionId: z.string().min(1).max(64),
  text: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(80))
    .refine(isSafeText, "Jawabannya nggak cocok."),
});

export const reactSchema = z.object({
  token: z.uuid(),
  emoji: z.enum(REACTION_EMOJIS),
});

export type RoomMember = { id: string; name: string };

/** State publik room (tanpa token). Ini yang disiarkan ke semua anggota. */
export type RoomState = {
  code: string;
  mode: RoomMode;
  relationship: Relationship;
  category: Category | null;
  intensity: number;
  /** Mode jodoh: siapa saja yang sudah menjawab (isi jawaban rahasia sampai dibuka). */
  answeredIds: string[];
  revealed: boolean;
  /** Mode jodoh: jawaban semua anggota, hanya terisi setelah `revealed`. */
  answers: Record<string, string> | null;
  hostId: string | null;
  turnMemberId: string | null;
  question: Question | null;
  questionCount: number;
  version: number;
  members: RoomMember[];
};

export type RoomSession = { memberId: string; token: string };
export type ReactionEvent = { memberId: string; emoji: ReactionEmoji; id: string };

// ── Akun (Fase 3) ─────────────────────────────────────────────
const savedQuestionFields = {
  text: z.string().trim().min(5).max(400),
  relationship: relationshipSchema,
  category: categorySchema,
  /** Opsional: hanya diisi kalau pertanyaan memang ada di bank. */
  questionId: z.uuid().optional(),
};

export const savedQuestionSchema = z.object(savedQuestionFields);
export type SavedQuestion = z.infer<typeof savedQuestionSchema>;

export const addFavoritesSchema = z.object({ items: z.array(savedQuestionSchema).min(1).max(50) });
export const removeFavoriteSchema = z.object({ text: savedQuestionFields.text });
export const addHistorySchema = savedQuestionSchema;

export type SavedRow = { id: string; text: string; relationship: Relationship; category: Category; created_at: string };
