import { useMemo, useState } from "react";
import { calcIpv4, calcIpv6, vlsm } from "../lib/net";
import type { ToolProps } from "../lib/link";
import type { Result } from "../lib/result";
import { CopyButton } from "./CopyButton";
import { ResultActions, ResultView } from "./ResultActions";
import { Card, ErrorBox, Field, buttonClass, helpClass, inputClass, safe } from "./ui";

export function Ipv4Tool({ params }: ToolProps) {
  const [input, setInput] = useState(params.get("ip") ?? "192.168.10.77/26");
  const { data: r, error } = useMemo(() => safe(() => calcIpv4(input)), [input]);

  const result: Result | null = r && {
    tool: "subnet",
    title: `IPv4 subnet ${input.trim()}`,
    params: [["ip", input.trim()]],
    rows: [
      { label: "CIDR", value: `/${r.cidr}` },
      { label: "Subnet mask", value: r.netmask },
      { label: "Wildcard mask", value: r.wildcard },
      { label: "Network address", value: r.network },
      { label: "Broadcast address", value: r.broadcast },
      { label: "Usable host range", value: `${r.firstHost} - ${r.lastHost}` },
      { label: "Usable hosts", value: r.usableHosts.toLocaleString("en-GB") },
      { label: "IP class", value: r.ipClass },
      { label: "Address scope", value: r.scope },
      { label: "Address (binary)", value: r.binaryAddress },
      { label: "Mask (binary)", value: r.binaryMask },
    ],
  };

  return (
    <Card title="IPv4 subnet calculator" description="Network, broadcast, host range and masks for one address.">
      <Field label="IPv4 address and prefix">
        <input
          className={inputClass}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          placeholder="192.168.10.77/26 or 10.0.0.1/255.255.255.0"
        />
      </Field>
      <ErrorBox message={error} />
      {result && <ResultView result={result} />}
      {r?.note && <p className={helpClass}>{r.note}</p>}
    </Card>
  );
}

export function Ipv6Tool({ params }: ToolProps) {
  const [input, setInput] = useState(params.get("ip") ?? "2001:db8:abcd:12::1/64");
  const { data: r, error } = useMemo(() => safe(() => calcIpv6(input)), [input]);

  const result: Result | null = r && {
    tool: "ipv6",
    title: `IPv6 subnet ${input.trim()}`,
    params: [["ip", input.trim()]],
    rows: [
      { label: "Address (compressed)", value: r.address },
      { label: "Address (full)", value: r.full },
      { label: "Prefix length", value: `/${r.cidr}` },
      { label: "Network address", value: `${r.network}/${r.cidr}` },
      { label: "Last address", value: r.lastAddress },
      { label: "Total addresses", value: r.totalAddresses },
      { label: "Address scope", value: r.scope },
    ],
  };

  return (
    <Card title="IPv6 subnet calculator" description="Network, last address and size of an IPv6 prefix.">
      <Field label="IPv6 address and prefix">
        <input
          className={inputClass}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          placeholder="2001:db8::1/64"
        />
      </Field>
      <ErrorBox message={error} />
      {result && <ResultView result={result} />}
    </Card>
  );
}

interface Request {
  id: number;
  name: string;
  hosts: string;
}

const EXAMPLE: Request[] = [
  { id: 1, name: "Servers", hosts: "100" },
  { id: 2, name: "Users", hosts: "400" },
  { id: 3, name: "Printers", hosts: "20" },
  { id: 4, name: "WAN link", hosts: "2" },
];

/** In a link, each subnet is one "net" value: the hosts, a colon, then the name. */
function requestsFromLink(params: URLSearchParams): Request[] {
  const nets = params.getAll("net").slice(0, 64);
  if (!nets.length) return EXAMPLE;
  return nets.map((net, i) => {
    const colon = net.indexOf(":");
    return { id: i + 1, hosts: net.slice(0, colon), name: net.slice(colon + 1) };
  });
}

export function VlsmTool({ params }: ToolProps) {
  const [base, setBase] = useState(params.get("base") ?? "10.20.0.0/22");
  const [requests, setRequests] = useState<Request[]>(() => requestsFromLink(params));
  const [nextId, setNextId] = useState(() => requests.length + 1);

  const { data: rows, error } = useMemo(
    () => safe(() => vlsm(base, requests.map((r) => ({ name: r.name, hosts: Number(r.hosts) })))),
    [base, requests],
  );

  const update = (id: number, patch: Partial<Request>) =>
    setRequests((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const result: Result | null = rows && {
    tool: "vlsm",
    title: `VLSM plan for ${base.trim()}`,
    params: [["base", base.trim()], ...requests.map((r): [string, string] => ["net", `${r.hosts}:${r.name}`])],
    rows: rows.map((r) => ({
      label: r.name,
      value: `${r.network}/${r.cidr}, hosts ${r.firstHost} - ${r.lastHost}, broadcast ${r.broadcast}, ${r.usableHosts} usable`,
    })),
  };

  return (
    <Card title="VLSM planner" description="Splits one network into subnets of different sizes, so few addresses go to waste.">
      <Field label="Base network to carve up">
        <input className={inputClass} value={base} onChange={(e) => setBase(e.target.value)} spellCheck={false} placeholder="10.20.0.0/22" />
      </Field>

      <div className="space-y-2">
        <span className="block text-xs font-semibold uppercase tracking-wider text-ink-400">Subnets needed (hosts)</span>
        {requests.map((r) => (
          <div key={r.id} className="grid grid-cols-[1fr_7rem_auto] gap-2">
            <input
              className={inputClass}
              value={r.name}
              aria-label="Subnet name"
              onChange={(e) => update(r.id, { name: e.target.value })}
            />
            <input
              className={inputClass}
              value={r.hosts}
              inputMode="numeric"
              aria-label="Hosts needed"
              onChange={(e) => update(r.id, { hosts: e.target.value })}
            />
            <button
              type="button"
              className={buttonClass}
              onClick={() => setRequests((list) => list.filter((x) => x.id !== r.id))}
              aria-label={`Remove ${r.name}`}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setRequests((list) => [...list, { id: nextId, name: `Subnet ${nextId}`, hosts: "10" }]);
            setNextId((n) => n + 1);
          }}
        >
          Add subnet
        </button>
      </div>

      <ErrorBox message={error} />

      {result && rows && rows.length > 0 && (
        <>
          <p className={helpClass}>Largest blocks are placed first, so each one starts on a clean boundary. Every block also needs one network and one broadcast address on top of the hosts.</p>
          <CopyButton
            label="Copy the whole plan"
            value={rows
              .map((r) => `${r.name}\t${r.network}/${r.cidr}\t${r.firstHost} - ${r.lastHost}\t${r.broadcast}\t${r.usableHosts} hosts`)
              .join("\n")}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Needed</th>
                  <th className="py-2 pr-3">Subnet</th>
                  <th className="py-2 pr-3">Usable range</th>
                  <th className="py-2 pr-3">Broadcast</th>
                  <th className="py-2 pr-3">Usable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800 font-mono text-ink-200">
                {rows.map((row) => (
                  <tr key={`${row.network}/${row.cidr}`}>
                    <td className="py-2 pr-3 font-sans">{row.name}</td>
                    <td className="py-2 pr-3">{row.requested}</td>
                    <td className="py-2 pr-3 text-term-300">
                      <span className="mr-2">{row.network}/{row.cidr}</span>
                      <CopyButton value={`${row.network}/${row.cidr}`} />
                    </td>
                    <td className="py-2 pr-3">{row.firstHost} - {row.lastHost}</td>
                    <td className="py-2 pr-3">{row.broadcast}</td>
                    <td className="py-2 pr-3">{row.usableHosts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ResultActions result={result} />
        </>
      )}
    </Card>
  );
}
