import { useMemo, useState } from "react";
import { calcIpv4, calcIpv6, vlsm } from "../lib/net";
import { CopyButton } from "./CopyButton";
import { Card, ErrorBox, Field, Row, Segmented, buttonClass, helpClass, inputClass, safe } from "./ui";

type Mode = "ipv4" | "ipv6" | "vlsm";

function IPv4Panel() {
  const [input, setInput] = useState("192.168.10.77/26");
  const { data: r, error } = useMemo(() => safe(() => calcIpv4(input)), [input]);

  return (
    <>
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
      {r && (
        <>
          <dl className="divide-y divide-ink-800">
            <Row label="CIDR" value={`/${r.cidr}`} />
            <Row label="Subnet mask" value={r.netmask} />
            <Row label="Wildcard mask" value={r.wildcard} />
            <Row label="Network address" value={r.network} />
            <Row label="Broadcast address" value={r.broadcast} />
            <Row label="Usable host range" value={`${r.firstHost} - ${r.lastHost}`} />
            <Row label="Usable hosts" value={r.usableHosts.toLocaleString("en-GB")} />
            <Row label="IP class" value={r.ipClass} />
            <Row label="Address scope" value={r.scope} />
            <Row label="Address (binary)" value={r.binaryAddress} />
            <Row label="Mask (binary)" value={r.binaryMask} />
          </dl>
          {r.note && <p className={helpClass}>{r.note}</p>}
        </>
      )}
    </>
  );
}

function IPv6Panel() {
  const [input, setInput] = useState("2001:db8:abcd:12::1/64");
  const { data: r, error } = useMemo(() => safe(() => calcIpv6(input)), [input]);

  return (
    <>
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
      {r && (
        <dl className="divide-y divide-ink-800">
          <Row label="Address (compressed)" value={r.address} />
          <Row label="Address (full)" value={r.full} />
          <Row label="Prefix length" value={`/${r.cidr}`} />
          <Row label="Network address" value={`${r.network}/${r.cidr}`} />
          <Row label="Last address" value={r.lastAddress} />
          <Row label="Total addresses" value={r.totalAddresses} />
          <Row label="Address scope" value={r.scope} />
        </dl>
      )}
    </>
  );
}

interface Request {
  id: number;
  name: string;
  hosts: string;
}

function VlsmPanel() {
  const [base, setBase] = useState("10.20.0.0/22");
  const [nextId, setNextId] = useState(5);
  const [requests, setRequests] = useState<Request[]>([
    { id: 1, name: "Servers", hosts: "100" },
    { id: 2, name: "Users", hosts: "400" },
    { id: 3, name: "Printers", hosts: "20" },
    { id: 4, name: "WAN link", hosts: "2" },
  ]);

  const { data: rows, error } = useMemo(
    () => safe(() => vlsm(base, requests.map((r) => ({ name: r.name, hosts: Number(r.hosts) })))),
    [base, requests],
  );

  const update = (id: number, patch: Partial<Request>) =>
    setRequests((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <>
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

      {rows && rows.length > 0 && (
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
        </>
      )}
    </>
  );
}

const MODES: { id: Mode; label: string }[] = [
  { id: "ipv4", label: "IPv4" },
  { id: "ipv6", label: "IPv6" },
  { id: "vlsm", label: "VLSM" },
];

export function SubnetCalc() {
  const [mode, setMode] = useState<Mode>("ipv4");

  return (
    <Card
      title="Subnet calculator"
      description="Works out network, broadcast and host ranges for IPv4 and IPv6, and splits a block with VLSM."
    >
      <Segmented label="Subnet mode" options={MODES} value={mode} onChange={setMode} />
      {mode === "ipv4" && <IPv4Panel />}
      {mode === "ipv6" && <IPv6Panel />}
      {mode === "vlsm" && <VlsmPanel />}
    </Card>
  );
}
