export type ActionState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string[]>;
  data?: Record<string, unknown>;
  requiresTwoFactor?: boolean;
  secondFactorPrompt?: boolean;
} | null;
