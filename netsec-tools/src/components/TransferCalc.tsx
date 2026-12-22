import { useMemo, useState } from "react";
import { OVERHEAD_PROFILES, SIZE_UNITS, SPEED_UNITS, formatSeconds, transferSeconds, type OverheadId, type SizeUnit, type SpeedUnit } from "../lib/transfer";
import { Card, ErrorBox, Field, Row, helpClass, inputClass, selectClass, safe } from "./ui";

const SAMPLE_SIZES: { label: string; value: number; unit: SizeUnit }[] = [
  { label: "1 GB", value: 1, unit: "GB" },
  { label: "10 GB", value: 10, unit: "GB" },
  { label: "100 GB", value: 100, unit: "GB" },
  { label: "1 TB", value: 1, unit: "TB" },
];

export function TransferCalc() {
  const [size, setSize] = useState("50");
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>("GB");
  const [speed, setSpeed] = useState("1");
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>("Gbps");
  const [overhead, setOverhead] = useState<OverheadId>("tcp4");

  const efficiency = OVERHEAD_PROFILES.find((p) => p.id === overhead)?.efficiency ?? 1;

  const { data: seconds, error } = useMemo(
    () => safe(() => transferSeconds(Number(size), sizeUnit, Number(speed), speedUnit, efficiency)),
    [size, sizeUnit, speed, speedUnit, efficiency],
  );

  const effectiveMbps = (Number(speed) * SPEED_UNITS[speedUnit] * efficiency) / 1e6;

  return (
    <Card title="Transfer time calculator" description="How long a file takes over a link, after protocol overhead. Decimal units, as drive and network vendors use them.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="File size">
          <div className="flex gap-2">
            <input className={inputClass} inputMode="decimal" value={size} onChange={(e) => setSize(e.target.value)} aria-label="File size value" />
            <select className={`${selectClass} w-28`} value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value as SizeUnit)} aria-label="File size unit">
              {(Object.keys(SIZE_UNITS) as SizeUnit[]).map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </Field>
        <Field label="Link speed">
          <div className="flex gap-2">
            <input className={inputClass} inputMode="decimal" value={speed} onChange={(e) => setSpeed(e.target.value)} aria-label="Link speed value" />
            <select className={`${selectClass} w-28`} value={speedUnit} onChange={(e) => setSpeedUnit(e.target.value as SpeedUnit)} aria-label="Link speed unit">
              {(Object.keys(SPEED_UNITS) as SpeedUnit[]).map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </Field>
      </div>

      <Field label="Protocol overhead">
        <select className={selectClass} value={overhead} onChange={(e) => setOverhead(e.target.value as OverheadId)}>
          {OVERHEAD_PROFILES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </Field>

      <ErrorBox message={error} />

      {seconds !== null && (
        <dl className="divide-y divide-ink-800">
          <Row label="Estimated time" value={formatSeconds(seconds)} />
          <Row label="Effective throughput" value={`${effectiveMbps.toLocaleString("en-GB", { maximumFractionDigits: 1 })} Mbps`} />
          <Row label="File throughput in megabytes" value={`${(effectiveMbps / 8).toLocaleString("en-GB", { maximumFractionDigits: 1 })} MB/s`} />
        </dl>
      )}

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Same link, common sizes</div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_SIZES.map((s) => {
            const t = safe(() => transferSeconds(s.value, s.unit, Number(speed), speedUnit, efficiency));
            return (
              <li key={s.label} className="rounded-md border border-ink-800 px-3 py-2 text-sm">
                <span className="text-ink-400">{s.label}: </span>
                <span className="font-mono text-ink-200">{t.data !== null ? formatSeconds(t.data) : "-"}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className={helpClass}>Real transfers also slow down for disk speed, congestion, encryption and retransmissions, so treat this as a best case.</p>
    </Card>
  );
}
