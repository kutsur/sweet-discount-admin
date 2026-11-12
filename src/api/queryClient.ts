import { QueryClient } from "@tanstack/react-query";

/**
 * The console's one query cache. Module-level so logout can empty it: what one account
 * saw (every guest's whole email, for an admin) must not show for the next one.
 */
export const queryClient = new QueryClient();
