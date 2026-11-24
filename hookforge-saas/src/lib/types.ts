import { z } from "zod";

// ─── AI output schemas (shared by server generation + client rendering) ────

export const ContentPackSchema = z.object({
  title: z.string().describe("Short internal title for this content pack, max 8 words."),
  twitter: z.object({
    hooks: z
      .array(z.string())
      .describe("Exactly 3 distinct A/B hook options for the first tweet."),
    tweets: z
      .array(z.string())
      .describe("The full thread, 5-9 tweets, each under 280 characters. First tweet uses hook option 1."),
    viralityScore: z.number().describe("Integer 0-100 estimate of viral potential."),
    viralityReason: z.string().describe("One sentence explaining the score."),
  }),
  linkedin: z.object({
    hook: z.string().describe("Scroll-stopping first 1-2 lines."),
    body: z.string().describe("Main body with short paragraphs and line breaks."),
    cta: z.string().describe("Closing call to action or question."),
  }),
  shortScript: z.object({
    hook: z.string().describe("Spoken hook for the first 3 seconds."),
    scenes: z
      .array(
        z.object({
          visual: z.string().describe("On-screen visual cue or B-roll direction."),
          voiceover: z.string().describe("Exact words spoken during this beat."),
        }),
      )
      .describe("4-6 beats that fit a 30-second video."),
    cta: z.string().describe("Spoken call to action for the last beat."),
  }),
  newsletter: z.object({
    subjectLines: z.array(z.string()).describe("Exactly 3 subject line options."),
    previewText: z.string().describe("Inbox preview text, under 100 characters."),
    body: z.string().describe("Newsletter body in plain text with short paragraphs."),
  }),
});

export type ContentPack = z.infer<typeof ContentPackSchema>;

export const StyleGuideSchema = z.object({
  summary: z.string().describe("Two-sentence description of the writer's voice."),
  tone: z.array(z.string()).describe("3-5 tone adjectives."),
  sentenceStyle: z.string().describe("How sentences are built: length, rhythm, punctuation."),
  vocabulary: z.array(z.string()).describe("Characteristic words or phrases."),
  formatting: z.string().describe("Formatting habits: emojis, line breaks, lists, casing."),
  dos: z.array(z.string()).describe("3-5 rules to follow to sound like this writer."),
  donts: z.array(z.string()).describe("3-5 things this writer never does."),
});

export type StyleGuide = z.infer<typeof StyleGuideSchema>;

// ─── Database row types ─────────────────────────────────────────────────────

export type GenerationStatus = "draft" | "scheduled" | "published";
export type InputType = "idea" | "notes" | "url";

export const GENERATION_STATUSES: GenerationStatus[] = ["draft", "scheduled", "published"];

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  niche: string | null;
  credits_used: number;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  status: string;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
}

export interface BrandVoice {
  id: string;
  user_id: string;
  name: string;
  samples: string;
  style_guide: StyleGuide;
  created_at: string;
}

export interface Generation {
  id: string;
  user_id: string;
  title: string;
  input_type: InputType;
  input_text: string;
  audience: string | null;
  voice_id: string | null;
  content: ContentPack;
  virality_score: number;
  status: GenerationStatus;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface UsageInfo {
  isPro: boolean;
  creditsUsed: number;
  freeLimit: number;
  /** null = unlimited (Pro). */
  remainingCredits: number | null;
}

// ─── API payloads ───────────────────────────────────────────────────────────

export const GenerateRequestSchema = z.object({
  inputType: z.enum(["idea", "notes", "url"]),
  input: z.string().trim().min(10, "Give the AI at least 10 characters to work with.").max(20000),
  audience: z.string().trim().max(200).optional().default(""),
  voiceId: z.string().uuid().nullable().optional(),
});

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const UpdateGenerationSchema = z
  .object({
    status: z.enum(["draft", "scheduled", "published"]).optional(),
    is_favorite: z.boolean().optional(),
    title: z.string().trim().min(1).max(120).optional(),
    content: ContentPackSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update." });

export const CreateVoiceSchema = z.object({
  name: z.string().trim().min(1, "Name your voice.").max(80),
  samples: z
    .string()
    .trim()
    .min(200, "Paste at least 200 characters of your writing so the AI can learn your style.")
    .max(15000),
});

export type ApiError = { error: string; code?: "PAYWALL" | "UNAUTHORIZED" | "INVALID" | "AI_ERROR" };
