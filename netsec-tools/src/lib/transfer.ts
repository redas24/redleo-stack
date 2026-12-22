// File transfer time with protocol overhead.

export const SIZE_UNITS = { MB: 1e6, GB: 1e9, TB: 1e12 } as const;
export const SPEED_UNITS = { Mbps: 1e6, Gbps: 1e9 } as const;
export type SizeUnit = keyof typeof SIZE_UNITS;
export type SpeedUnit = keyof typeof SPEED_UNITS;

// Ethernet frame: 1518 bytes + 8 preamble + 12 inter-frame gap = 1538 bytes on the wire.
export const OVERHEAD_PROFILES = [
  { id: "raw", label: "Raw link speed (no overhead)", efficiency: 1 },
  { id: "tcp4", label: "TCP over IPv4 on Ethernet (MSS 1460 of 1538 bytes)", efficiency: 1460 / 1538 },
  { id: "tcp6", label: "TCP over IPv6 on Ethernet (MSS 1440 of 1538 bytes)", efficiency: 1440 / 1538 },
  { id: "https", label: "HTTPS over TCP/IPv4 (TLS records, estimate)", efficiency: 0.9 },
] as const;

export type OverheadId = (typeof OVERHEAD_PROFILES)[number]["id"];

export function transferSeconds(sizeValue: number, sizeUnit: SizeUnit, speedValue: number, speedUnit: SpeedUnit, efficiency: number): number {
  if (!(sizeValue > 0) || !(speedValue > 0)) throw new Error("Size and speed must be greater than zero.");
  const bits = sizeValue * SIZE_UNITS[sizeUnit] * 8;
  const bitsPerSecond = speedValue * SPEED_UNITS[speedUnit] * efficiency;
  return bits / bitsPerSecond;
}

export function formatSeconds(total: number): string {
  if (total < 1) return "under a second";
  if (total < 59.95) return `${total.toFixed(1)} seconds`;
  total = Math.round(total); // round first, so 119.7 becomes 2m and not "1m 60s"
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const seconds = total % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (seconds && !days) parts.push(`${seconds}s`);
  return parts.join(" ");
}
