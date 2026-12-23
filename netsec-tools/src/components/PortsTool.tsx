import { useMemo, useState } from "react";
import { PORTS, searchPorts } from "../lib/ports";
import type { ToolProps } from "../lib/link";
import { CopyButton } from "./CopyButton";
import { ResultActions } from "./ResultActions";
import { Card, Field, helpClass, inputClass } from "./ui";

export function PortsTool({ params }: ToolProps) {
  const [query, setQuery] = useState(params.get("q") ?? "");
  const matches = useMemo(() => searchPorts(query), [query]);

  return (
    <Card title="Port and protocol reference" description={`Search ${PORTS.length} common ports by number, protocol, service name or security note.`}>
      <Field label="Search">
        <input className={inputClass} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ssh, 443, database, udp..." spellCheck={false} />
      </Field>
      {query.trim() && matches.length > 0 && (
        <ResultActions
          result={{
            tool: "ports",
            title: `Ports matching "${query.trim()}"`,
            params: [["q", query.trim()]],
            rows: matches.map((p) => ({ label: `${p.port} ${p.proto}`, value: `${p.service}. ${p.note}` })),
          }}
        />
      )}
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-ink-500">
            <tr>
              <th className="py-2 pr-3">Port</th>
              <th className="py-2 pr-3">Proto</th>
              <th className="py-2 pr-3">Service</th>
              <th className="py-2 pr-3">Security note</th>
              <th className="py-2"><span className="sr-only">Copy</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-800">
            {matches.map((p) => (
              <tr key={`${p.port}-${p.service}`} className="align-top">
                <td className="py-2 pr-3 font-mono text-term-300">{p.port}</td>
                <td className="py-2 pr-3 font-mono text-ink-300">{p.proto}</td>
                <td className="py-2 pr-3 text-ink-200">{p.service}</td>
                <td className="py-2 pr-3 text-ink-400">{p.note}</td>
                <td className="py-2"><CopyButton value={`${p.port} ${p.proto} ${p.service}: ${p.note}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {matches.length === 0 && <p className={helpClass}>No match. Try a shorter word or a port number.</p>}
    </Card>
  );
}
