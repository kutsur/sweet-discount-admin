import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./envelope";

/** TanStack Query's own default for queries in the browser. */
const MAX_RETRIES = 3;

/**
 * Retries only what may pass on its own — a 5xx, a network failure. A 4xx is the API's
 * answer to this request (no session, no access, nothing there, `invalid_id`, invalid
 * input, too many requests) and a retry gets the same one; a 401's would also start a
 * refresh of its own each time.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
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
