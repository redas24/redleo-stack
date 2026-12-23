// A finished calculation, and the ways to write it down: plain text, email link, QR content.
import { buildHash, type Params } from "./link";

export interface ResultRow {
  label: string;
  value: string;
}

export interface Result {
  tool: string;
  title: string;
  rows: ResultRow[];
  /** Inputs that reopen this result. Left out when the input may be private (hashes and encoders). */
  params?: Params;
}

/** Mail apps and browsers start cutting links off at around 2,000 characters. */
const MAX_MAIL_URL = 1900;
/** More text than this gives a QR code too dense for most phone cameras. */
const MAX_QR_BYTES = 900;

export function resultLink(result: Result, origin: string): string | null {
  return result.params ? `${origin}/${buildHash(result.tool, result.params)}` : null;
}

export function resultText(result: Result, origin: string): string {
  const link = resultLink(result, origin);
  const lines = [result.title, "", ...result.rows.map((r) => `${r.label}: ${r.value}`)];
  if (link) lines.push("", `Open it again: ${link}`);
  return lines.join("\n");
}

export interface MailLinks {
  app: string;
  gmail: string;
  /** True when the full result did not fit and only the link to it is in the email. */
  shortened: boolean;
}

/** Returns null when the result cannot fit in an email link at all. */
export function mailLinks(result: Result, origin: string): MailLinks | null {
  const subject = encodeURIComponent(`${result.title} (Redas23 NetSec Tools)`);
  const build = (text: string, shortened: boolean): MailLinks => {
    const body = encodeURIComponent(text.replace(/\n/g, "\r\n"));
    return {
      app: `mailto:?subject=${subject}&body=${body}`,
      gmail: `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`,
      shortened,
    };
  };
  const fits = (links: MailLinks) => Math.max(links.app.length, links.gmail.length) <= MAX_MAIL_URL;

  const full = build(resultText(result, origin), false);
  if (fits(full)) return full;
  const link = resultLink(result, origin);
  if (!link) return null;
  const short = build(`${result.title}\n\nOpen the full result: ${link}`, true);
  return fits(short) ? short : null;
}

/** What the phone gets: the link when there is one, otherwise the result as text. Null when it is too long. */
export function qrContent(result: Result, origin: string): { text: string; isLink: boolean } | null {
  const link = resultLink(result, origin);
  const text = link ?? resultText(result, origin);
  return new TextEncoder().encode(text).length <= MAX_QR_BYTES ? { text, isLink: link !== null } : null;
}

export function resultFileName(result: Result, date: Date): string {
  return `redas23-${result.tool}-${date.toISOString().slice(0, 10)}.txt`;
}
