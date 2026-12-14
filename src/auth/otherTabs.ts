import { store } from "../store";
import { endLocalSession } from "./session";
import { SESSION_STORAGE_KEY, tokenStorage } from "./tokenStorage";

/**
 * Follows the session other tabs keep in localStorage: logging out there, or signing in as
 * someone else, ends the session here as well (A2). Only here — the stored tokens are
 * already the other tab's doing, and the new user's must survive this tab's cleanup. The
 * same user's token rotated by another tab changes nothing: this tab's access token is
 * still good, and its next refresh reads the new refresh token.
 */
export function followOtherTabs(): void {
  if (typeof window === "undefined") return;
  window.addEventListener("storage", (event) => {
    // `key` is null when another tab cleared all of localStorage.
    if (event.key !== null && event.key !== SESSION_STORAGE_KEY) return;

    const { status, user } = store.getState().auth;
    if (status === "unauthenticated" || !user) return;

    const stored = tokenStorage.load();
    if (!stored || stored.user?.id !== user.id) endLocalSession();
  });
}
