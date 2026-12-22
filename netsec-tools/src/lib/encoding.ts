// Base64 and hex conversion that is safe for any Unicode text, not only ASCII.
import { bytesToHex } from "./hash";

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("The decoded bytes are not readable UTF-8 text (it may be binary data).");
  }
}

export function toBase64(text: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Accepts standard Base64 and the URL-safe form (- and _), as used in JWTs. */
export function fromBase64(input: string): string {
  let binary: string;
  try {
    binary = atob(input.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    throw new Error("That is not valid Base64.");
  }
  return decodeUtf8(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

export const toHex = (text: string): string => bytesToHex(new TextEncoder().encode(text));

export function fromHex(input: string): string {
  const clean = input.replace(/0x|[\s:]/gi, "");
  if (!/^([0-9a-f]{2})*$/i.test(clean)) {
    throw new Error("Hex needs an even number of digits, using 0 to 9 and a to f.");
  }
  return decodeUtf8(Uint8Array.from(clean.match(/../g) ?? [], (pair) => parseInt(pair, 16)));
}
