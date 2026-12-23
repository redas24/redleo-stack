// Saved results. They live in this browser's localStorage and are never uploaded.
import type { Params } from "./link";
import type { Result, ResultRow } from "./result";

export interface SavedResult extends Result {
  id: string;
  savedAt: string;
}

export const SAVED_KEY = "redas23-saved-v1";
export const MAX_SAVED = 100;

const isPairOfText = (p: unknown): p is [string, string] =>
  Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === "string");

const isRow = (r: unknown): r is ResultRow =>
  typeof (r as ResultRow | null)?.label === "string" && typeof (r as ResultRow).value === "string";

function isSaved(x: unknown): x is SavedResult {
  const s = x as Partial<SavedResult> | null;
  return (
    [s?.id, s?.savedAt, s?.tool, s?.title].every((v) => typeof v === "string") &&
    Array.isArray(s?.rows) &&
    s.rows.every(isRow) &&
    (s.params === undefined || (Array.isArray(s.params) && (s.params as unknown[]).every(isPairOfText)))
  );
}

/** Reads the stored text. Anything damaged is skipped, so one bad entry cannot break the page. */
export function parseSaved(text: string | null): SavedResult[] {
  if (!text) return [];
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter(isSaved) : [];
  } catch {
    return [];
  }
}

const sameResult = (a: Result, b: Result) =>
  a.tool === b.tool && a.title === b.title && JSON.stringify([a.rows, a.params]) === JSON.stringify([b.rows, b.params]);

/** Puts the result on top. Saving the same one twice moves it up and does not add a copy. */
export function addSaved(list: SavedResult[], result: Result, id: string, now: Date): SavedResult[] {
  const others = list.filter((s) => !sameResult(s, result));
  if (others.length >= MAX_SAVED) {
    throw new Error(`You already have ${MAX_SAVED} saved results. Delete some first.`);
  }
  const params: Params | undefined = result.params;
  return [{ id, savedAt: now.toISOString(), tool: result.tool, title: result.title, rows: result.rows, params }, ...others];
}

// ---------- Browser storage, shared by every component and every open tab ----------

const listeners = new Set<() => void>();
let cache: { text: string | null; list: SavedResult[] } = { text: null, list: [] };

export function getSaved(): SavedResult[] {
  let text: string | null = null;
  try {
    text = localStorage.getItem(SAVED_KEY);
  } catch {
    // Storage is blocked (some private modes). Show an empty list.
  }
  if (text !== cache.text) cache = { text, list: parseSaved(text) };
  return cache.list;
}

function store(list: SavedResult[]): void {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  } catch {
    throw new Error("Your browser did not allow saving. Use Download instead.");
  }
  listeners.forEach((notify) => notify());
}

export const saveResult = (result: Result): void => store(addSaved(getSaved(), result, crypto.randomUUID(), new Date()));
export const deleteSaved = (id: string): void => store(getSaved().filter((s) => s.id !== id));
export const deleteAllSaved = (): void => store([]);

export function subscribeSaved(notify: () => void): () => void {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}
