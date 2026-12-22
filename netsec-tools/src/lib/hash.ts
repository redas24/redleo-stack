// All four hashes in one call. Used by the browser (Hashes tab) and by the Worker (/api/hash).
// SHA comes from the built-in Web Crypto API. Web Crypto has no MD5, so that one is in md5.ts.
import { md5 } from "./md5";

export interface Hashes {
  md5: string;
  sha1: string;
  sha256: string;
  sha512: string;
}

export const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export async function hashText(text: string): Promise<Hashes> {
  const bytes = new TextEncoder().encode(text);
  const sha = async (name: "SHA-1" | "SHA-256" | "SHA-512") =>
    bytesToHex(new Uint8Array(await crypto.subtle.digest(name, bytes)));
  const [sha1, sha256, sha512] = await Promise.all([sha("SHA-1"), sha("SHA-256"), sha("SHA-512")]);
  return { md5: md5(bytes), sha1, sha256, sha512 };
}
