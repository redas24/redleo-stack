// Linux permission maths for the chmod tab.

export interface Perms {
  read: boolean;
  write: boolean;
  exec: boolean;
}

export interface ChmodState {
  owner: Perms;
  group: Perms;
  other: Perms;
  setuid: boolean;
  setgid: boolean;
  sticky: boolean;
}

const digit = (p: Perms): number => (p.read ? 4 : 0) + (p.write ? 2 : 0) + (p.exec ? 1 : 0);

export function toOctal(s: ChmodState): string {
  const core = `${digit(s.owner)}${digit(s.group)}${digit(s.other)}`;
  const special = (s.setuid ? 4 : 0) + (s.setgid ? 2 : 0) + (s.sticky ? 1 : 0);
  return special ? `${special}${core}` : core;
}

function triple(p: Perms, special: boolean, specialChars: [string, string]): string {
  const x = p.exec ? (special ? specialChars[0] : "x") : special ? specialChars[1] : "-";
  return (p.read ? "r" : "-") + (p.write ? "w" : "-") + x;
}

export function toSymbolic(s: ChmodState, directory = false): string {
  return (
    (directory ? "d" : "-") +
    triple(s.owner, s.setuid, ["s", "S"]) +
    triple(s.group, s.setgid, ["s", "S"]) +
    triple(s.other, s.sticky, ["t", "T"])
  );
}

export function fromOctal(text: string): ChmodState {
  const t = text.trim();
  if (!/^[0-7]{3,4}$/.test(t)) throw new Error("Enter 3 or 4 octal digits (0 to 7), for example 755 or 1777.");
  const [sp, o, g, w] = t.padStart(4, "0").split("").map(Number);
  const p = (n: number): Perms => ({ read: Boolean(n & 4), write: Boolean(n & 2), exec: Boolean(n & 1) });
  return {
    setuid: Boolean(sp & 4),
    setgid: Boolean(sp & 2),
    sticky: Boolean(sp & 1),
    owner: p(o),
    group: p(g),
    other: p(w),
  };
}

/** Quotes a path for the shell only when it needs it. A leading ~/ stays outside the quotes, so it still expands. */
function shellQuote(path: string): string {
  if (/^[\w./~+-]+$/.test(path)) return path;
  if (path.startsWith("~/")) return `~/${shellQuote(path.slice(2))}`;
  return `'${path.replace(/'/g, "'\\''")}'`;
}

export function chmodCommand(s: ChmodState, path: string, recursive: boolean): string {
  const target = path.trim() || "path/to/file";
  // "--" ends the options, so a file named "-rf" is not read as a flag.
  const end = target.startsWith("-") ? "-- " : "";
  return `chmod ${recursive ? "-R " : ""}${toOctal(s)} ${end}${shellQuote(target)}`;
}
