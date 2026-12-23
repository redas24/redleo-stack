import { useMemo, useState } from "react";
import type { ToolProps } from "../lib/link";
import type { Result } from "../lib/result";
import { calcUmask } from "../lib/umask";
import { ResultView } from "./ResultActions";
import { Card, ErrorBox, Field, Segmented, helpClass, inputClass, safe } from "./ui";

const PRESETS = [
  { id: "022", label: "022: others can read" },
  { id: "002", label: "002: group can write" },
  { id: "027", label: "027: group reads, others nothing" },
  { id: "077", label: "077: only me" },
] as const;

export function UmaskTool({ params }: ToolProps) {
  const [input, setInput] = useState(params.get("m") ?? "022");
  const { data: r, error } = useMemo(() => safe(() => calcUmask(input)), [input]);

  const result: Result | null = r && {
    tool: "umask",
    title: `umask ${r.umask}`,
    params: [["m", r.umask]],
    rows: [
      { label: "New files", value: `${r.file.octal} ${r.file.symbolic}` },
      { label: "New directories", value: `${r.directory.octal} ${r.directory.symbolic}` },
      { label: "Permissions that stay (umask -S)", value: r.allowed },
      { label: "Command", value: `umask ${r.umask}` },
    ],
  };

  return (
    <Card title="Umask calculator" description="Shows the permissions that new files and directories get.">
      <Field label="Umask">
        <input className={inputClass} value={input} inputMode="numeric" maxLength={4} onChange={(e) => setInput(e.target.value)} />
      </Field>
      <Segmented<string> label="Common values" options={PRESETS} value={input.trim().slice(-3)} onChange={setInput} />
      <ErrorBox message={error} />
      {result && <ResultView result={result} />}
      <p className={helpClass}>
        Umask is the opposite of chmod: each digit says what to take away. Programs normally ask for 666 on files and 777 on directories, and the umask
        removes its bits from that. New files are therefore not executable until you run chmod.
      </p>
      <p className={helpClass}>
        The command lasts until you close the terminal. To keep it, add it to <code className="font-mono text-ink-300">~/.bashrc</code> or{" "}
        <code className="font-mono text-ink-300">~/.zshrc</code>. It does not change files that already exist.
      </p>
    </Card>
  );
}
