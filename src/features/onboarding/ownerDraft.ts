/** The venue's owner as the quick form holds it. */
export interface OwnerDraft {
  enabled: boolean;
  email: string;
  displayName: string;
}

export const EMPTY_OWNER: OwnerDraft = { enabled: true, email: "", displayName: "" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ownerDraftError(draft: OwnerDraft): string | null {
  if (!draft.enabled) return null;
  return EMAIL.test(draft.email.trim()) ? null : "Укажите почту собственника";
}
