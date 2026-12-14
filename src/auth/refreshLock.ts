/**
 * One refresh at a time across all of this console's tabs. Each tab keeps its own access
 * token in memory but they share the refresh token in localStorage, and two refreshes with
 * one token are reuse: the API revokes the whole login (D-010).
 */
const LOCK_NAME = "sweet-discount-admin.refresh-lock";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * How long a tab keeps the lock after its refresh. The next tab reads the refresh token this
 * one saved, and a localStorage write reaches other tabs on its own way, not together with
 * the lock's release: without the wait, the next tab can still read the token just spent.
 */
const HANDOVER_MS = 100;

/**
 * Runs `task` while no other tab runs one; its result comes as soon as it is done, the lock
 * goes HANDOVER_MS later. The Web Locks API orders tabs exactly, but browsers expose it only
 * in a secure context (HTTPS or localhost); elsewhere — the console on plain HTTP — a claim
 * in localStorage stands in for it.
 */
export function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let ran = false;
    const underLock = async () => {
      ran = true;
      try {
        resolve(await task());
      } catch (error) {
        reject(error);
      }
      await sleep(HANDOVER_MS);
    };

    if (typeof navigator !== "undefined" && navigator.locks) {
      // Refused before it ran (a document being torn down, say): fall back, never skip the order.
      navigator.locks.request(LOCK_NAME, underLock).catch(() => {
        if (!ran) void withStorageClaim(underLock);
      });
    } else {
      void withStorageClaim(underLock);
    }
  });
}

// The fallback. localStorage is shared by an origin's tabs but has no compare-and-set: a tab
// that finds the claim free writes its own, waits for writes to reach the other tabs, and
// reads it back. Of two tabs that claim at once both read back the later write, and only its
// owner goes on. The owner renews the claim while it works and drops it when its page goes
// away (a reload or a closed tab mid-refresh), as the browser does with a Web Lock; one left
// behind anyway (a crashed tab) lapses, so no tab waits on it for longer than CLAIM_TTL_MS.
const CLAIM_TTL_MS = 15_000;
const RENEW_EVERY_MS = 3_000;
/**
 * Twice the longest a localStorage write is allowed to take to reach the other tabs (100 ms,
 * as for HANDOVER_MS; in a browser it takes a few). A tab that has not seen this claim yet
 * can still write its own up to that long after it, and that write needs as long again to
 * arrive here; the read-back must come after both.
 */
const SETTLE_MS = 200;
const RECHECK_MS = 100;

interface Claim {
  owner: string;
  expiresAt: number;
}

const tabId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
let claimsMade = 0;
/** This tab's claims, held or being made: what `pagehide` drops. */
const ownClaims = new Set<string>();
let dropsOnPagehide = false;

function readClaim(): Claim | null {
  const raw = localStorage.getItem(LOCK_NAME);
  if (!raw) return null;
  try {
    const claim = JSON.parse(raw) as Partial<Claim>;
    return typeof claim.owner === "string" && typeof claim.expiresAt === "number"
      ? { owner: claim.owner, expiresAt: claim.expiresAt }
      : null;
  } catch {
    return null;
  }
}

function writeClaim(owner: string): void {
  localStorage.setItem(LOCK_NAME, JSON.stringify({ owner, expiresAt: Date.now() + CLAIM_TTL_MS }));
}

function dropClaim(owner: string): void {
  ownClaims.delete(owner);
  try {
    if (readClaim()?.owner === owner) localStorage.removeItem(LOCK_NAME);
  } catch {
    // Unavailable now; the claim lapses on its own.
  }
}

function dropOwnClaims(): void {
  for (const owner of ownClaims) dropClaim(owner);
}

async function acquire(owner: string): Promise<void> {
  for (;;) {
    const claim = readClaim();
    if (!claim || claim.expiresAt <= Date.now()) {
      writeClaim(owner);
      await sleep(SETTLE_MS);
      if (readClaim()?.owner === owner) return;
    }
    // Jittered, so tabs that lost together do not claim together again.
    await sleep(RECHECK_MS + Math.random() * RECHECK_MS);
  }
}

async function withStorageClaim<T>(task: () => Promise<T>): Promise<T> {
  // Per call, not per tab: a second refresh in this tab (a new session's) waits its turn too.
  claimsMade += 1;
  const owner = `${tabId}:${claimsMade}`;
  if (!dropsOnPagehide && typeof window !== "undefined") {
    window.addEventListener("pagehide", dropOwnClaims);
    dropsOnPagehide = true;
  }
  ownClaims.add(owner);
  try {
    await acquire(owner);
  } catch {
    // localStorage is unavailable, so no other tab shares this one's tokens: nothing to order.
    ownClaims.delete(owner);
    return task();
  }

  const renew = setInterval(() => {
    try {
      if (readClaim()?.owner === owner) writeClaim(owner);
    } catch {
      // Gone mid-task; the claim lapses on its own.
    }
  }, RENEW_EVERY_MS);
  try {
    return await task();
  } finally {
    clearInterval(renew);
    dropClaim(owner);
  }
}
