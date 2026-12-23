import { useMemo, useState } from "react";
import { analyzePassword } from "../lib/security";
import { CopyButton } from "./CopyButton";
import { Card, Field, helpClass, inputClass, buttonClass } from "./ui";

export function EntropyTool() {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const result = useMemo(() => analyzePassword(password), [password]);
  const meter = Math.min(100, (result.entropyBits / 128) * 100);
  const barColor = result.entropyBits < 40 ? "bg-danger" : result.entropyBits < 70 ? "bg-warn" : "bg-term-500";

  return (
    <Card
      title="Password and API key strength"
      description="Estimates entropy and crack time. Everything runs in your browser, and nothing you type is sent anywhere."
    >
      <Field label="Password or API key">
        <div className="flex gap-2">
          <input
            className={inputClass}
            type={visible ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder="Type or paste a test value"
          />
          <button type="button" className={buttonClass} onClick={() => setVisible((v) => !v)}>
            {visible ? "Hide" : "Show"}
          </button>
        </div>
      </Field>

      <div>
        <div className="flex items-center justify-between text-sm text-ink-300">
          <span>Entropy</span>
          <span className="flex items-center gap-2 font-mono">
            {result.entropyBits.toFixed(1)} bits
            <CopyButton value={`${result.entropyBits.toFixed(1)} bits`} />
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-800" role="meter" aria-label="Entropy" aria-valuemin={0} aria-valuemax={128} aria-valuenow={Math.round(result.entropyBits)}>
          <div className={`h-full ${barColor} transition-all`} style={{ width: `${meter}%` }} />
        </div>
        <p className={`${helpClass} mt-2`}>
          Length {result.length}, character pool {result.poolSize}. Bits = length × log2(pool). Meter full at 128 bits.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-ink-800">
        <table className="w-full text-sm">
          <thead className="bg-ink-950 text-left text-xs uppercase tracking-wider text-ink-500">
            <tr>
              <th className="px-3 py-2">Attack scenario</th>
              <th className="px-3 py-2">Average time to crack</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-800">
            {result.crackTimes.map((t) => (
              <tr key={t.label}>
                <td className="px-3 py-2 text-ink-300">{t.label}</td>
                <td className="px-3 py-2 font-mono text-term-300">
                  <span className="flex items-center justify-between gap-2">
                    {password ? t.display : "-"}
                    {password && <CopyButton value={t.display} />}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {password && result.warnings.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-warn">
          {result.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <p className={helpClass}>
        This assumes a truly random string of this length and mix. A dictionary word or a pattern is far weaker than the number suggests. For real
        secrets, use a password manager to generate them. This tool has no Save or Send button on purpose, so a password cannot end up in an inbox.
      </p>
    </Card>
  );
}
