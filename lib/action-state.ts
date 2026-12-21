/** Shared shape returned by every form server action. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  /** Echoed back so forms keep what the user typed (never passwords). */
  values?: Record<string, string>;
};

export const initialActionState: ActionState = {};
