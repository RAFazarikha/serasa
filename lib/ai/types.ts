export type GenerateRequest = {
  system: string;
  prompt: string;
  temperature?: number;
};

export type Provider = "gemini" | "groq";

/** Dilempar saat provider kena rate limit / quota, supaya pemanggil bisa pindah provider. */
export class LLMError extends Error {
  constructor(
    message: string,
    readonly provider: Provider,
    readonly status?: number,
  ) {
    super(message);
    this.name = "LLMError";
  }
}
