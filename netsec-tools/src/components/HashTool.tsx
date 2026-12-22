import { useEffect, useMemo, useState } from "react";
import { fromBase64, fromHex, toBase64, toHex } from "../lib/encoding";
import { hashText, type Hashes } from "../lib/hash";
import { Card, ErrorBox, Field, Row, Segmented, helpClass, inputClass, safe } from "./ui";

const CONVERSIONS = [
  { id: "toBase64", label: "Text to Base64", run: toBase64 },
  { id: "fromBase64", label: "Base64 to text", run: fromBase64 },
  { id: "toHex", label: "Text to hex", run: toHex },
  { id: "fromHex", label: "Hex to text", run: fromHex },
] as const;

type ConversionId = (typeof CONVERSIONS)[number]["id"];

function Hasher() {
  const [text, setText] = useState("hello");
  const [hashes, setHashes] = useState<Hashes | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false; // ignore a slow result if the text changed in the meantime
    hashText(text).then(
      (result) => {
        if (stale) return;
        setHashes(result);
        setError(null);
      },
      () => {
        if (stale) return;
        setHashes(null);
        setError("Your browser blocked Web Crypto. It only works over HTTPS or on localhost.");
      },
    );
    return () => {
      stale = true;
    };
  }, [text]);

  return (
    <>
      <Field label="Text to hash">
        <textarea className={`${inputClass} min-h-24`} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <ErrorBox message={error} />
      {hashes && (
        <dl className="divide-y divide-ink-800">
          <Row label="MD5 (broken, checksums only)" value={hashes.md5} />
          <Row label="SHA-1 (broken, legacy only)" value={hashes.sha1} />
          <Row label="SHA-256" value={hashes.sha256} />
          <Row label="SHA-512" value={hashes.sha512} />
        </dl>
      )}
      <p className={helpClass}>
        A hash is a one-way fingerprint, not encryption. To store passwords, use a slow algorithm such as Argon2id or bcrypt.
      </p>
    </>
  );
}

function Converter() {
  const [text, setText] = useState("Hello, redas23.com");
  const [id, setId] = useState<ConversionId>("toBase64");
  const conversion = CONVERSIONS.find((c) => c.id === id) ?? CONVERSIONS[0];
  const { data: output, error } = useMemo(() => safe(() => conversion.run(text)), [conversion, text]);

  return (
    <>
      <Segmented label="Conversion" options={CONVERSIONS} value={id} onChange={setId} />
      <Field label="Input">
        <textarea className={`${inputClass} min-h-24`} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <ErrorBox message={error} />
      {output && (
        <dl>
          <Row label="Output" value={output} />
        </dl>
      )}
      <p className={helpClass}>Base64 and hex only change how data is written. Anyone can reverse them, so they do not protect a secret.</p>
    </>
  );
}

const MODES = [
  { id: "hash", label: "Hash generator" },
  { id: "convert", label: "Base64 / hex" },
] as const;

export function HashTool() {
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("hash");
  return (
    <Card title="Hashes and encoders" description="Runs in your browser. The text you type is not sent anywhere.">
      <Segmented label="Tool" options={MODES} value={mode} onChange={setMode} />
      {mode === "hash" ? <Hasher /> : <Converter />}
    </Card>
  );
}
