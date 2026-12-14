import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./envelope";

/**
 * Answers a retry cannot change: no session (the client has already tried a refresh), no
 * access, nothing there, invalid input, or "too many requests" — retrying the last only
 * makes it worse. Each retry of a 401 would also start a refresh of its own.
 */
const FINAL_STATUSES: ReadonlySet<number> = new Set([401, 403, 404, 422, 429]);

/** TanStack Query's own default for queries in the browser. */
const MAX_RETRIES = 3;

/** Retries what may pass on its own — 5xx, a network failure — and nothing the API meant. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && FINAL_STATUSES.has(error.status)) return false;
  return failureCount < MAX_RETRIES;
}

/**
 * The console's one query cache. Module-level so logout can empty it: what one account
 * saw (every guest's whole email, for an admin) must not show for the next one.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: shouldRetryQuery },
  },
});
