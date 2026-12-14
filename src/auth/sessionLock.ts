/**
 * Every write of the stored session — a refresh, a sign-in, a logout — happens under one lock
 * shared by all of this console's tabs. Each tab keeps its own access token in memory but they
 * share the refresh token in localStorage: two refreshes with one token are reuse, and the API
 * revokes the whole login (D-010); a refresh that writes back while another tab signs in or
 * logs out can put an old session over the new one, or back after the logout.
 */
// Named for what it first guarded; kept, so tabs of the previous build share it during a deploy.
const LOCK_NAME = "sweet-discount-admin.refresh-lock";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * How long a tab keeps the lock after its task. The next tab reads the session this one
 * saved, and a localStorage write reaches other tabs on its own way, not together with the
 * lock's release: without the wait, the next tab can still read the token just spent.
 */
const HANDOVER_MS = 100;

/** How long a task waits for the lock, and what it does if that runs out. */
export interface LockWait {
  atMostMs: number;
  /** Run without the lock (true) or fail with SessionLockWaitTimeout (false). */
  thenRunAnyway: boolean;
}

/**
 * For a refresh. A holder's own refresh gives up after 10 s, so this is a queue of hung
 * refreshes or a broken lock, not a normal wait. A refresh out of turn could spend a token
 * another tab is using (D-010), so it fails instead: the request reports no connection, the
 * session stays, and the next 401 tries again.
 */
export const REFRESH_LOCK_WAIT: LockWait = { atMostMs: 30_000, thenRunAnyway: false };

/**
 * For a sign-in or a logout: the person asked for it, so after one hung refresh's worth of
 * waiting it goes ahead — as before the lock — and a late refresh checks storage before it
 * writes anything.
 */
export const USER_ACTION_LOCK_WAIT: LockWait = { atMostMs: 12_000, thenRunAnyway: true };

export class SessionLockWaitTimeout extends Error {
  constructor() {
    super("Waited too long for another tab to finish with the session");
    this.name = "SessionLockWaitTimeout";
  }
}

/**
 * Runs `task` while no other tab runs one; its result comes as soon as it is done, the lock
 * goes HANDOVER_MS later. The Web Locks API orders tabs exactly, but browsers expose it only
 * in a secure context (HTTPS or localhost); elsewhere — the console on plain HTTP — a claim
 * in localStorage stands in for it.
 */
export function withSessionLock<T>(task: () => Promise<T>, wait: LockWait): Promise<T> {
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
    const waitedTooLong = () => {
      if (wait.thenRunAnyway) void underLock();
      else reject(new SessionLockWaitTimeout());
    };
    const deadline = Date.now() + wait.atMostMs;

    if (typeof navigator !== "undefined" && navigator.locks) {
      const giveUp = new AbortController();
      const timer = setTimeout(() => giveUp.abort(), wait.atMostMs);
      navigator.locks
        .request(LOCK_NAME, { signal: giveUp.signal }, () => {
          clearTimeout(timer);
          return underLock();
        })
        .catch(() => {
          clearTimeout(timer);
          if (ran) return;
          if (giveUp.signal.aborted) waitedTooLong();
          // Refused for another reason (a document being torn down, say): fall back, never skip the order.
          else void withStorageClaim(underLock, deadline, waitedTooLong);
        });
    } else {
      void withStorageClaim(underLock, deadline, waitedTooLong);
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

/**
 * A claim that has lapsed, or one that lapses further off than a claim can be written for:
 * written before the clock was set back, it would otherwise hold every tab for that long.
 */
function isStale(claim: Claim): boolean {
  const now = Date.now();
  return claim.expiresAt <= now || claim.expiresAt > now + CLAIM_TTL_MS;
}

/** True once the claim is this tab's; false if the deadline passed first. */
async function acquire(owner: string, deadline: number): Promise<boolean> {
  while (Date.now() < deadline) {
    const claim = readClaim();
    if (!claim || isStale(claim)) {
      writeClaim(owner);
      await sleep(SETTLE_MS);
      if (readClaim()?.owner === owner) return true;
    }
    // Jittered, so tabs that lost together do not claim together again.
    await sleep(RECHECK_MS + Math.random() * RECHECK_MS);
  }
  return false;
}

async function withStorageClaim(
  task: () => Promise<void>,
  deadline: number,
  waitedTooLong: () => void,
): Promise<void> {
  // Per call, not per tab: a second task in this tab (a new session's) waits its turn too.
  claimsMade += 1;
  const owner = `${tabId}:${claimsMade}`;
  if (!dropsOnPagehide && typeof window !== "undefined") {
    window.addEventListener("pagehide", dropOwnClaims);
    dropsOnPagehide = true;
  }
  ownClaims.add(owner);
  let acquired: boolean;
  try {
    acquired = await acquire(owner, deadline);
  } catch {
    // localStorage is unavailable, so no other tab shares this one's tokens: nothing to order.
    ownClaims.delete(owner);
    return task();
  }
  if (!acquired) {
    dropClaim(owner);
    waitedTooLong();
    return;
  }

  const renew = setInterval(() => {
    try {
      if (readClaim()?.owner === owner) writeClaim(owner);
    } catch {
      // Gone mid-task; the claim lapses on its own.
    }
  }, RENEW_EVERY_MS);
  try {
    await task();
  } finally {
    clearInterval(renew);
    dropClaim(owner);
  }
}
