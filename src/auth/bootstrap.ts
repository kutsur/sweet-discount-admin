import { refreshSession } from "../api/client";
import { store } from "../store";
import { statusChanged, userHydrated } from "./authSlice";
import { followOtherTabs } from "./otherTabs";
import { tokenStorage } from "./tokenStorage";

let started = false;

/** Runs once per app load: resumes a persisted session via silent refresh, or marks unauthenticated. */
export function bootstrapAuth() {
  if (started) return;
  started = true;
  followOtherTabs();

  const persisted = tokenStorage.load();
  if (!persisted) {
    store.dispatch(statusChanged("unauthenticated"));
    return;
  }

  store.dispatch(userHydrated(persisted.user));
  store.dispatch(statusChanged("bootstrapping"));
  void refreshSession().then((result) => {
    // "refreshed" and "ended" have set the status already. A refresh that did not go
    // through (429, a deploy's 502, offline) keeps the session: open the console without
    // an access token — its first request gets a 401 and tries the refresh again.
    if (result.outcome === "failed") store.dispatch(statusChanged("authenticated"));
  });
}
