// Pure IP maths (no DOM), used by the Subnet tab.

export interface Ipv4Result {
  address: string;
  cidr: number;
  netmask: string;
  wildcard: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  usableHosts: number;
  ipClass: string;
  scope: string;
  binaryAddress: string;
  binaryMask: string;
  note: string | null;
}

export interface Ipv6Result {
  address: string;
  full: string;
  cidr: number;
  network: string;
  lastAddress: string;
  totalAddresses: string;
  scope: string;
}

export interface VlsmRow {
  name: string;
  requested: number;
  cidr: number;
  network: string;
  firstHost: string;
  lastHost: string;
  broadcast: string;
  usableHosts: number;
}

export function ipv4ToInt(text: string): number {
  const parts = text.trim().split(".");
  if (parts.length !== 4) {
    throw new Error(`"${text}" is not an IPv4 address. Use four numbers, for example 192.168.1.10.`);
  }
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) {
      throw new Error(`"${part}" is not a valid octet. Each part must be 0 to 255.`);
    }
    value = value * 256 + Number(part);
  }
  return value >>> 0;
}

export function intToIpv4(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

export function cidrToMaskInt(cidr: number): number {
  if (cidr === 0) return 0;
  return (0xffffffff << (32 - cidr)) >>> 0;
}

/** Returns the prefix length for a dotted mask such as 255.255.255.0, or null if it is not a valid mask. */
export function maskIntToCidr(mask: number): number | null {
  const bits = mask.toString(2).padStart(32, "0");
  if (!/^1*0*$/.test(bits)) return null;
  return bits.split("1").length - 1;
}

function toBinary(n: number): string {
  return [24, 16, 8, 0].map((shift) => ((n >>> shift) & 255).toString(2).padStart(8, "0")).join(".");
}

export function parseIpv4Input(input: string): { address: number; cidr: number } {
  const [addr, suffix, extra] = input.trim().split("/");
  if (!addr || suffix === undefined || extra !== undefined) {
    throw new Error("Use CIDR notation, for example 192.168.1.10/24.");
  }
  const address = ipv4ToInt(addr);
  const cidr = /^\d{1,2}$/.test(suffix) ? Number(suffix) : maskIntToCidr(ipv4ToInt(suffix));
  if (cidr === null || cidr < 0 || cidr > 32) {
    throw new Error(`"${suffix}" is not a valid prefix length (0 to 32) or netmask.`);
  }
  return { address, cidr };
}

function ipv4Scope(a: number): string {
  const o1 = a >>> 24;
  const o2 = (a >>> 16) & 255;
  if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) return "Private (RFC 1918)";
  if (o1 === 127) return "Loopback";
  if (o1 === 169 && o2 === 254) return "Link-local";
  if (o1 === 100 && o2 >= 64 && o2 <= 127) return "Shared address space (CGNAT, RFC 6598)";
  if (o1 >= 224 && o1 < 240) return "Multicast";
  if (o1 >= 240) return "Reserved";
  return "Public / other";
}

export function calcIpv4(input: string): Ipv4Result {
  const { address, cidr } = parseIpv4Input(input);
  const mask = cidrToMaskInt(cidr);
  const wildcard = (~mask) >>> 0;
  const network = (address & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;

  let firstHost = network + 1;
  let lastHost = broadcast - 1;
  let usableHosts = 2 ** (32 - cidr) - 2;
  let note: string | null = null;

  if (cidr === 32) {
    firstHost = network;
    lastHost = network;
    usableHosts = 1;
    note = "/32 is a single host route.";
  } else if (cidr === 31) {
    firstHost = network;
    lastHost = broadcast;
    usableHosts = 2;
    note = "/31 is a point-to-point link. Both addresses are usable (RFC 3021).";
  }

  const first = address >>> 24;
  const ipClass = first < 128 ? "A" : first < 192 ? "B" : first < 224 ? "C" : first < 240 ? "D (multicast)" : "E (reserved)";

  return {
    address: intToIpv4(address),
    cidr,
    netmask: intToIpv4(mask),
    wildcard: intToIpv4(wildcard),
    network: intToIpv4(network),
    broadcast: intToIpv4(broadcast),
    firstHost: intToIpv4(firstHost),
    lastHost: intToIpv4(lastHost),
    usableHosts,
    ipClass,
    scope: ipv4Scope(address),
    binaryAddress: toBinary(address),
    binaryMask: toBinary(mask),
    note,
  };
}

// ---------- IPv6 ----------

const IPV6_BITS = 128n;
const IPV6_FULL = (1n << IPV6_BITS) - 1n;

export function ipv6ToBig(text: string): bigint {
  const addr = text.trim().toLowerCase().split("%")[0];
  const halves = addr.split("::");
  if (halves.length > 2) throw new Error("An IPv6 address can contain '::' only once.");
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;

  if (halves.length === 1 && head.length !== 8) {
    throw new Error("IPv6 needs eight groups of 16 bits. Use '::' to shorten a run of zeros.");
  }
  if (halves.length === 2 && missing < 1) throw new Error("Too many groups for the '::' shortcut.");

  const zeros = halves.length === 2 ? missing : 0;
  const groups = [...head, ...new Array<string>(zeros).fill("0"), ...tail];
  let value = 0n;
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) {
      throw new Error(`"${group}" is not a valid IPv6 group. Use 1 to 4 hex digits.`);
    }
    value = (value << 16n) | BigInt(parseInt(group, 16));
  }
  return value;
}

function ipv6Groups(v: bigint): number[] {
  return Array.from({ length: 8 }, (_, i) => Number((v >> BigInt((7 - i) * 16)) & 0xffffn));
}

export function ipv6Full(v: bigint): string {
  return ipv6Groups(v).map((g) => g.toString(16).padStart(4, "0")).join(":");
}

/** RFC 5952 style: lowest-value zeros compressed to '::', longest run of two or more groups. */
export function ipv6Compressed(v: bigint): string {
  const g = ipv6Groups(v).map((x) => x.toString(16));
  let bestStart = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (g[i] === "0") {
      let j = i;
      while (j < 8 && g[j] === "0") j++;
      if (j - i >= 2 && j - i > bestLen) {
        bestStart = i;
        bestLen = j - i;
      }
      i = j;
    } else {
      i++;
    }
  }
  if (bestStart === -1) return g.join(":");
  const left = g.slice(0, bestStart).join(":");
  const right = g.slice(bestStart + bestLen).join(":");
  return `${left}::${right}`;
}

function ipv6Scope(v: bigint): string {
  if (v === 1n) return "Loopback (::1)";
  if (v === 0n) return "Unspecified (::)";
  const top = v >> 112n;
  if ((top & 0xffc0n) === 0xfe80n) return "Link-local (fe80::/10)";
  if ((top & 0xfe00n) === 0xfc00n) return "Unique local (fc00::/7)";
  if ((top & 0xff00n) === 0xff00n) return "Multicast (ff00::/8)";
  if (v >> 32n === 0xffffn) return "IPv4-mapped (::ffff:0:0/96)";
  return "Global unicast / other";
}

export function calcIpv6(input: string): Ipv6Result {
  const [addr, suffix, extra] = input.trim().split("/");
  if (!addr || suffix === undefined || extra !== undefined) {
    throw new Error("Use the form 2001:db8::1/64.");
  }
  if (!/^\d{1,3}$/.test(suffix) || Number(suffix) > 128) throw new Error("Prefix length must be 0 to 128.");
  const cidr = Number(suffix);
  const value = ipv6ToBig(addr);
  const hostBits = IPV6_BITS - BigInt(cidr);
  const mask = (IPV6_FULL << hostBits) & IPV6_FULL;
  const network = value & mask;
  const last = network | (IPV6_FULL ^ mask);
  return {
    address: ipv6Compressed(value),
    full: ipv6Full(value),
    cidr,
    network: ipv6Compressed(network),
    lastAddress: ipv6Compressed(last),
    totalAddresses: (1n << hostBits).toLocaleString("en-GB"),
    scope: ipv6Scope(value),
  };
}

// ---------- VLSM ----------

/** Allocates the largest requests first, each on the next aligned block inside the base network. */
export function vlsm(baseInput: string, requests: { name: string; hosts: number }[]): VlsmRow[] {
  const base = parseIpv4Input(baseInput);
  const baseNet = (base.address & cidrToMaskInt(base.cidr)) >>> 0;
  const baseLast = baseNet + 2 ** (32 - base.cidr) - 1;
  const sorted = [...requests].sort((a, b) => b.hosts - a.hosts);
  let cursor = baseNet;

  return sorted.map((req) => {
    if (!Number.isInteger(req.hosts) || req.hosts < 1) {
      throw new Error(`"${req.name || "Unnamed"}": the host count must be a whole number, at least 1.`);
    }
    let bits = 2; // smallest block is /30 (2 usable hosts)
    while (2 ** bits < req.hosts + 2) bits++;
    if (bits > 32) throw new Error(`"${req.name}" needs more addresses than exist.`);
    const size = 2 ** bits;
    const start = Math.ceil(cursor / size) * size;
    const end = start + size - 1;
    if (end > baseLast) {
      throw new Error(`No room left in ${baseInput} for "${req.name || "Unnamed"}". Use a bigger base network or fewer hosts.`);
    }
    cursor = end + 1;
    return {
      name: req.name || "Unnamed",
      requested: req.hosts,
      cidr: 32 - bits,
      network: intToIpv4(start),
      firstHost: intToIpv4(start + 1),
      lastHost: intToIpv4(end - 1),
      broadcast: intToIpv4(end),
      usableHosts: size - 2,
    };
  });
}
