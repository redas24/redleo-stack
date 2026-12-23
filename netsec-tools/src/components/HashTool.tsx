import { useEffect, useMemo, useState } from "react";
import { fromBase64, fromHex, toBase64, toHex } from "../lib/encoding";
import { hashText, type Hashes } from "../lib/hash";
import { ResultView } from "./ResultActions";
import { Card, ErrorBox, Field, Segmented, helpClass, inputClass, safe } from "./ui";

const CONVERSIONS = [
  { id: "toBase64", label: "Text to Base64", run: toBase64 },
  { id: "fromBase64", label: "Base64 to text", run: fromBase64 },
  { id: "toHex", label: "Text to hex", run: toHex },
  { id: "fromHex", label: "Hex to text", run: fromHex },
] as const;

type ConversionId = (typeof CONVERSIONS)[number]["id"];

export function HashTool() {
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
    <Card title="Hash generator" description="Runs in your browser. The text you type is not sent anywhere.">
      <Field label="Text to hash">
        <textarea className={`${inputClass} min-h-24`} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <ErrorBox message={error} />
      {hashes && (
        <ResultView
          // Only the hashes are saved or sent. The original text may be private.
          result={{
            tool: "hash",
            title: "Text hashes",
            rows: [
              { label: "MD5 (broken, checksums only)", value: hashes.md5 },
              { label: "SHA-1 (broken, legacy only)", value: hashes.sha1 },
              { label: "SHA-256", value: hashes.sha256 },
              { label: "SHA-512", value: hashes.sha512 },
            ],
          }}
        />
      )}
      <p className={helpClass}>
        A hash is a one-way fingerprint, not encryption. To store passwords, use a slow algorithm such as Argon2id or bcrypt.
      </p>
    </Card>
  );
}

export function EncodeTool() {
  const [text, setText] = useState("Hello, redas23.com");
  const [id, setId] = useState<ConversionId>("toBase64");
  const conversion = CONVERSIONS.find((c) => c.id === id) ?? CONVERSIONS[0];
  const { data: output, error } = useMemo(() => safe(() => conversion.run(text)), [conversion, text]);

  return (
    <Card title="Base64 and hex" description="Runs in your browser. The text you type is not sent anywhere.">
      <Segmented label="Conversion" options={CONVERSIONS} value={id} onChange={setId} />
      <Field label="Input">
        <textarea className={`${inputClass} min-h-24`} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <ErrorBox message={error} />
      {output && <ResultView result={{ tool: "encode", title: conversion.label, rows: [{ label: "Output", value: output }] }} />}
      <p className={helpClass}>Base64 and hex only change how data is written. Anyone can reverse them, so they do not protect a secret.</p>
    </Card>
  );
}
