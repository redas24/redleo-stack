import { useState } from "react";
import { chmodCommand, fromOctal, toOctal, toSymbolic, type ChmodState, type Perms } from "../lib/chmod";
import type { ToolProps } from "../lib/link";
import { CopyButton } from "./CopyButton";
import { ResultActions } from "./ResultActions";
import { Card, ErrorBox, Field, helpClass, inputClass, safe } from "./ui";

type Role = "owner" | "group" | "other";
type Bit = keyof Perms;

const ROLES: { id: Role; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "group", label: "Group" },
  { id: "other", label: "Public (others)" },
];
const BITS: { id: Bit; label: string }[] = [
  { id: "read", label: "Read (r = 4)" },
  { id: "write", label: "Write (w = 2)" },
  { id: "exec", label: "Execute (x = 1)" },
];

export function ChmodCalc({ params }: ToolProps) {
  const [perms, setPerms] = useState<ChmodState>(() => safe(() => fromOctal(params.get("mode") ?? "755")).data ?? fromOctal("755"));
  const [octalText, setOctalText] = useState(() => toOctal(perms));
  const [octalError, setOctalError] = useState<string | null>(null);
  const [isDirectory, setIsDirectory] = useState(params.get("dir") === "1");
  const [path, setPath] = useState(params.get("path") ?? "/var/www/html");
  const [recursive, setRecursive] = useState(params.get("r") === "1");

  const applyState = (next: ChmodState) => {
    setPerms(next);
    setOctalText(toOctal(next));
    setOctalError(null);
  };

  const setBit = (role: Role, bit: Bit, value: boolean) => {
    applyState({ ...perms, [role]: { ...perms[role], [bit]: value } });
  };

  const onOctalChange = (text: string) => {
    setOctalText(text);
    try {
      setPerms(fromOctal(text));
      setOctalError(null);
    } catch (e) {
      setOctalError(e instanceof Error ? e.message : "Invalid value");
    }
  };

  const symbolic = toSymbolic(perms, isDirectory);
  const command = chmodCommand(perms, path, recursive);

  return (
    <Card title="Linux permissions (chmod)" description="Tick the boxes, or type an octal value. Both stay in sync.">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Octal value">
            <input
              className={inputClass}
              value={octalText}
              inputMode="numeric"
              maxLength={4}
              onChange={(e) => onOctalChange(e.target.value)}
              aria-invalid={octalError !== null}
            />
          </Field>
          <ErrorBox message={octalError} />

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-ink-500">
                  <th className="py-2 text-left font-semibold">Who</th>
                  {BITS.map((b) => (
                    <th key={b.id} className="py-2 text-center font-semibold">{b.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {ROLES.map((role) => (
                  <tr key={role.id}>
                    <td className="py-3 text-ink-200">{role.label}</td>
                    {BITS.map((bit) => (
                      <td key={bit.id} className="py-3 text-center">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-term-500"
                          checked={perms[role.id][bit.id]}
                          aria-label={`${role.label} ${bit.label}`}
                          onChange={(e) => setBit(role.id, bit.id, e.target.checked)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-ink-300">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-term-500" checked={perms.setuid} onChange={(e) => applyState({ ...perms, setuid: e.target.checked })} />
              Setuid (4)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-term-500" checked={perms.setgid} onChange={(e) => applyState({ ...perms, setgid: e.target.checked })} />
              Setgid (2)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-term-500" checked={perms.sticky} onChange={(e) => applyState({ ...perms, sticky: e.target.checked })} />
              Sticky (1)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-term-500" checked={isDirectory} onChange={(e) => setIsDirectory(e.target.checked)} />
              It is a directory
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <dl className="space-y-3 rounded-lg bg-ink-950 p-4">
            <div>
              <dt className="text-xs uppercase tracking-wider text-ink-500">Symbolic</dt>
              <dd className="mt-1 flex items-center justify-between gap-2">
                <code className="font-mono text-lg text-term-300">{symbolic}</code>
                <CopyButton value={symbolic} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-ink-500">Octal</dt>
              <dd className="mt-1 flex items-center justify-between gap-2">
                <code className="font-mono text-lg text-term-300">{toOctal(perms)}</code>
                <CopyButton value={toOctal(perms)} />
              </dd>
            </div>
          </dl>

          <Field label="Path (file or directory)">
            <input className={inputClass} value={path} onChange={(e) => setPath(e.target.value)} spellCheck={false} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-ink-300">
            <input type="checkbox" className="accent-term-500" checked={recursive} onChange={(e) => setRecursive(e.target.checked)} />
            Apply recursively (-R)
          </label>

          <div className="flex items-center gap-2 rounded-lg bg-ink-950 p-3">
            <code className="min-w-0 flex-1 break-all font-mono text-sm text-term-300">{command}</code>
            <CopyButton value={command} />
          </div>

          <ResultActions
            result={{
              tool: "chmod",
              title: command,
              params: [
                ["mode", toOctal(perms)],
                ["path", path],
                ["r", recursive ? "1" : "0"],
                ["dir", isDirectory ? "1" : "0"],
              ],
              rows: [
                { label: "Command", value: command },
                { label: "Octal", value: toOctal(perms) },
                { label: "Symbolic", value: symbolic },
              ],
            }}
          />

          <p className={helpClass}>
            Careful with -R: it gives every file the same mode, so 755 also makes plain files executable. To set files and folders separately, use
            <code className="mx-1 rounded bg-ink-950 px-1 font-mono text-ink-300">find . -type f -exec chmod 644 {"{}"} +</code>
            and
            <code className="mx-1 rounded bg-ink-950 px-1 font-mono text-ink-300">find . -type d -exec chmod 755 {"{}"} +</code>.
          </p>
        </div>
      </div>
    </Card>
  );
}
