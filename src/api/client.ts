import createClient from "openapi-fetch";
import type { paths } from "./schema.gen";
import { accessTokenRefreshed } from "../auth/authSlice";
import { REFRESH_LOCK_WAIT, SessionLockWaitTimeout, withSessionLock } from "../auth/sessionLock";
import { endLocalSession, endSession, sessionEpoch } from "../auth/session";
import { tokenStorage } from "../auth/tokenStorage";
import { store } from "../store";

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/v1";

export const api = createClient<paths>({ baseUrl });

// Holds an unconsumed clone of each in-flight request (taken before the body stream is read),
// so a 401 can be retried with a fresh Authorization header once refreshed.
const requestClones = new Map<string, Request>();

// The session each in-flight request was sent under. A 401 that arrives after that session
// ended (logout, someone else signed in) is that session's answer: refreshing now would
// rotate the next session's tokens and replay the request — a mutation, too — as its user.
const requestEpochs = new Map<string, number>();

export type RefreshResult =
  /** New tokens are saved; retry with this access token. */
  | { outcome: "refreshed"; accessToken: string }
  /** The API refused the refresh token, or there is none: the session is over and has been ended. */
  | { outcome: "ended" }
  /**
   * The refresh did not go through — 429, 5xx, a network failure, any other answer. The
   * session stays: the waiting request fails with this, and the next 401 tries again.
   */
  | { outcome: "failed"; failure: Response | Error };

/**
 * The refresh's refusal as a response of its own, for the requests that waited on it —
 * openapi-fetch has already read the original's body. Each waiter takes a clone.
 */
function refusalResponse(response: Response, error: unknown): Response {
  const headers = new Headers({ "Content-Type": "application/json" });
  const retryAfter = response.headers.get("Retry-After");
  if (retryAfter) headers.set("Retry-After", retryAfter);
  // A 2xx without tokens is not a success either; report it as a bad gateway answer.
  const status = response.ok ? 502 : response.status;
  return new Response(JSON.stringify(error ?? null), { status, headers });
}

/** A refresh that has not answered by then has hung, and holds the lock for every tab. */
const REFRESH_TIMEOUT_MS = 10_000;

async function performRefresh(): Promise<RefreshResult> {
  const startedIn = sessionEpoch();
  try {
    return await withSessionLock(() => refreshUnderLock(startedIn), REFRESH_LOCK_WAIT);
  } catch (error) {
    if (!(error instanceof SessionLockWaitTimeout)) throw error;
    // Other tabs' refreshes kept the lock all this while: the API is not answering them.
    return { outcome: "failed", failure: new TypeError(error.message) };
  }
}

async function refreshUnderLock(startedIn: number): Promise<RefreshResult> {
  // The session ended here while this waited for the lock: there is nothing of it to refresh.
  if (sessionEpoch() !== startedIn) {
    return { outcome: "ended" };
  }

  // Read under the lock, not before it: another tab may have rotated the token meanwhile,
  // and the one it replaced is spent. That rotation does not save this tab the request —
  // access tokens stay in each tab's memory, never in storage — so it refreshes as well,
  // with the token that is current now.
  const stored = tokenStorage.load();
  const refreshToken = stored?.refreshToken;
  if (!refreshToken) {
    // Nothing to refresh with (logged out in another tab, storage unavailable): over. Only
    // here — this read may predate another tab's sign-in, which clearing would wipe out.
    endLocalSession();
    return { outcome: "ended" };
  }
  // Another tab signed in as someone else: those tokens are theirs to use, not this tab's to
  // take over (with the previous user's screens) or to clear — this tab only lets go.
  if (stored.user?.id !== store.getState().auth.user?.id) {
    endLocalSession();
    return { outcome: "ended" };
  }

  let result;
  try {
    result = await api.POST("/auth/refresh", {
      body: { refresh_token: refreshToken },
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
  } catch (error) {
    // The timeout rejects with a DOMException, whose text is the browser's own and in English;
    // as a TypeError it reads "no connection to the server", like any other failed fetch.
    const failure =
      error instanceof TypeError
        ? error
        : new TypeError(error instanceof Error ? error.message : String(error));
    return { outcome: "failed", failure };
  }

  // Logged out, or someone else signed in, while this was in flight: these tokens are not
  // the current session's to keep, and that session is not this refresh's to end.
  if (sessionEpoch() !== startedIn) {
    return { outcome: "ended" };
  }

  // Other tabs log out and sign in without the lock, so storage is checked again before it
  // is written: what this refresh sent may no longer be what storage holds.
  const now = tokenStorage.load();
  const storageHoldsSent = now?.refreshToken === refreshToken;

  const { data, error, response } = result;
  if (data) {
    const { access_token, refresh_token } = data.data;
    if (!now || now.user?.id !== stored.user?.id) {
      // Logged out, or someone else signed in, in another tab while this was in flight.
      endLocalSession();
      return { outcome: "ended" };
    }
    // The same user's newer token (a sign-in in another tab) stays; the access token is valid.
    if (storageHoldsSent) tokenStorage.saveRefreshToken(refresh_token);
    store.dispatch(accessTokenRefreshed(access_token));
    return { outcome: "refreshed", accessToken: access_token };
  }

  // The only answer that ends the session: the token is expired, revoked or was reused.
  // A non-JSON body parses to a string, hence the optional `error?.error`. Storage is
  // cleared only if it still holds that token, not a session another tab started meanwhile.
  if (response.status === 401 && error?.error?.code === "refresh_token_invalid") {
    if (storageHoldsSent) endSession();
    else endLocalSession();
    return { outcome: "ended" };
  }

  return { outcome: "failed", failure: refusalResponse(response, error) };
}

let inFlight: { epoch: number; promise: Promise<RefreshResult> } | null = null;

/**
 * Shares one in-flight refresh across concurrent 401s. Two refreshes with the same token
 * count as reuse, and the API answers reuse by revoking the whole login — so this tab
 * never sends a second one while the first is out, and waits for other tabs' to finish
 * (withSessionLock). A new session gets its own.
 */
export function refreshSession(): Promise<RefreshResult> {
  if (!inFlight || inFlight.epoch !== sessionEpoch()) {
    const current = {
      epoch: sessionEpoch(),
      promise: performRefresh().finally(() => {
        if (inFlight === current) inFlight = null;
      }),
    };
    inFlight = current;
  }
  return inFlight.promise;
}

api.use({
  onRequest({ id, request }) {
    const { accessToken } = store.getState().auth;
    if (accessToken) {
      request.headers.set("Authorization", `Bearer ${accessToken}`);
    }
    requestClones.set(id, request.clone());
    requestEpochs.set(id, sessionEpoch());
    return request;
  },
  async onResponse({ id, request, response }) {
    const clone = requestClones.get(id);
    requestClones.delete(id);
    const sentIn = requestEpochs.get(id);
    requestEpochs.delete(id);

    const isAuthEndpoint = request.url.includes("/auth/");
    if (response.status !== 401 || isAuthEndpoint || !clone) {
      return response;
    }
    if (sentIn !== sessionEpoch()) {
      return response;
    }

    const result = await refreshSession();
    switch (result.outcome) {
      case "refreshed":
        // Same rule if the session ended between the refresh's own epoch check and here.
        if (sentIn !== sessionEpoch()) return response;
        clone.headers.set("Authorization", `Bearer ${result.accessToken}`);
        return fetch(clone);
      case "ended":
        return response;
      case "failed":
        // A network failure surfaces as the TypeError fetch() throws, like any other request's.
        if (result.failure instanceof Response) return result.failure.clone();
        throw result.failure;
    }
  },
  onError({ id }) {
    requestClones.delete(id);
    requestEpochs.delete(id);
  },
});
