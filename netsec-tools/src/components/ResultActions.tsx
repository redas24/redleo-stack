import { Suspense, lazy, useState } from "react";
import { mailLinks, qrContent, resultFileName, resultLink, resultText, type Result } from "../lib/result";
import { saveResult } from "../lib/saved";
import { CopyButton } from "./CopyButton";
import { useToast } from "./Toast";
import { Row, buttonClass, helpClass } from "./ui";

// Loaded only when someone opens the phone panel, so the page itself stays small.
const QrCode = lazy(() => import("./QrCode"));

export function downloadText(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function EmailPanel({ result }: { result: Result }) {
  const links = mailLinks(result, window.location.origin);
  if (!links) return <p className={helpClass}>This result is too long for an email link. Use Download and attach the file.</p>;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <a className={buttonClass} href={links.app}>
          Open my mail app
        </a>
        <a className={buttonClass} href={links.gmail} target="_blank" rel="noopener noreferrer">
          Open in Gmail
        </a>
      </div>
      <p className={helpClass}>
        {links.shortened
          ? "This result is long, so the email holds a link that opens it. "
          : "The email is already written. "}
        Add your own address and press Send. This site never sees your address.
      </p>
    </>
  );
}

function PhonePanel({ result }: { result: Result }) {
  const { notify } = useToast();
  const origin = window.location.origin;
  const qr = qrContent(result, origin);
  const canShare = typeof navigator.share === "function";

  const share = async () => {
    try {
      await navigator.share({ title: result.title, text: resultText(result, origin) });
    } catch (e) {
      // Closing the share menu is not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) notify("Sharing failed. Use Copy or Download.");
    }
  };

  return (
    <>
      {canShare && (
        <button type="button" className={buttonClass} onClick={share}>
          Share from this device
        </button>
      )}
      {qr ? (
        <>
          <Suspense fallback={<p className={helpClass}>Drawing the QR code...</p>}>
            <QrCode text={qr.text} label={`QR code for ${result.title}`} />
          </Suspense>
          <p className={helpClass}>
            {qr.isLink
              ? "Scan it with your phone camera. The same calculation opens on the phone."
              : "Scan it with your phone camera. The code holds the result as text."}
          </p>
        </>
      ) : (
        <p className={helpClass}>This result is too long for a QR code. Use Email or Download.</p>
      )}
    </>
  );
}

export function ResultActions({ result, canSave = true }: { result: Result; canSave?: boolean }) {
  const { notify } = useToast();
  const [panel, setPanel] = useState<"email" | "phone" | null>(null);
  const toggle = (name: "email" | "phone") => setPanel((open) => (open === name ? null : name));
  const link = resultLink(result, window.location.origin);

  const save = () => {
    try {
      saveResult(result);
      notify("Saved in this browser");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Keep or send this result">
        {canSave && (
          <button type="button" className={buttonClass} onClick={save}>
            Save
          </button>
        )}
        <button type="button" className={buttonClass} aria-expanded={panel === "email"} onClick={() => toggle("email")}>
          Email
        </button>
        <button type="button" className={buttonClass} aria-expanded={panel === "phone"} onClick={() => toggle("phone")}>
          Phone
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => downloadText(resultFileName(result, new Date()), resultText(result, window.location.origin))}
        >
          Download
        </button>
        {link && <CopyButton value={link} label="Copy link" />}
      </div>
      {panel && (
        <div className="space-y-3 rounded-lg border border-ink-800 bg-ink-950 p-4">
          {panel === "email" ? <EmailPanel result={result} /> : <PhonePanel result={result} />}
        </div>
      )}
    </div>
  );
}

/** The usual result: a list of values with Copy buttons, then the actions. */
export function ResultView({ result, canSave }: { result: Result; canSave?: boolean }) {
  return (
    <>
      <dl className="divide-y divide-ink-800">
        {result.rows.map((r, i) => (
          <Row key={`${i}-${r.label}`} label={r.label} value={r.value} />
        ))}
      </dl>
      <ResultActions result={result} canSave={canSave} />
    </>
  );
}
