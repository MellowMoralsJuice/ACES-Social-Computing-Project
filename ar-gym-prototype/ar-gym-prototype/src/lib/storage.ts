/** localStorage helpers that never throw (private mode, full disk, blocked storage). */

export function loadJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the app still works, it just will not remember */
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export const KEYS = {
  // v4: the stages changed (goals onboarding in, survey out).
  session: 'argym.session.v4',
  // v4: breadcrumbs are text or audio; there are no hotspots, layers or roles.
  content: 'argym.content.v4',
  adminToken: 'argym.admin.v1',
  /** true when the admin chose QR codes that point to the page's own address instead of the fixed one. */
  qrPageAddress: 'argym.admin.qr-page-address',
  /** Session id of the participant who has already seen the one-time Loaf hint. */
  loafHint: 'argym.hint.loaf',
  /** Session id of the participant who dismissed "Turn your phone sideways". */
  turnHint: 'argym.hint.turn',
};
