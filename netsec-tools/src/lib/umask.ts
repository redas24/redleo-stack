// umask removes permissions from new files and folders.
import { fromOctal, toOctal, toSymbolic } from "./chmod";

export interface UmaskResult {
  umask: string;
  file: { octal: string; symbolic: string };
  directory: { octal: string; symbolic: string };
  /** What `umask -S` prints: the permissions that stay. */
  allowed: string;
}

export function calcUmask(input: string): UmaskResult {
  const text = input.trim();
  if (!/^0?[0-7]{3}$/.test(text)) throw new Error("Enter 3 octal digits (0 to 7), for example 022. A 0 in front is fine.");
  const mask = parseInt(text, 8);
  const describe = (base: number, isDirectory: boolean) => {
    const state = fromOctal((base & ~mask).toString(8).padStart(3, "0"));
    return { octal: toOctal(state), symbolic: toSymbolic(state, isDirectory) };
  };
  const directory = describe(0o777, true);
  const letters = directory.symbolic.slice(1).match(/.../g) ?? [];
  return {
    umask: text.slice(-3).padStart(4, "0"),
    file: describe(0o666, false),
    directory,
    allowed: ["u", "g", "o"].map((who, i) => `${who}=${(letters[i] ?? "").replace(/-/g, "")}`).join(","),
  };
}
