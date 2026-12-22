import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { chmodCommand, fromOctal, toOctal, toSymbolic } from "../src/lib/chmod";
import { fromBase64, fromHex, toBase64, toHex } from "../src/lib/encoding";
import { md5 } from "../src/lib/md5";
import { calcIpv4, calcIpv6, vlsm } from "../src/lib/net";
import { searchPorts } from "../src/lib/ports";
import { analyzePassword, formatDuration } from "../src/lib/security";
import { formatSeconds, transferSeconds } from "../src/lib/transfer";

describe("IPv4", () => {
  it("splits a /26", () => {
    expect(calcIpv4("192.168.10.77/26")).toMatchObject({
      network: "192.168.10.64",
      broadcast: "192.168.10.127",
      firstHost: "192.168.10.65",
      lastHost: "192.168.10.126",
      netmask: "255.255.255.192",
      wildcard: "0.0.0.63",
      usableHosts: 62,
      ipClass: "C",
      binaryMask: "11111111.11111111.11111111.11000000",
    });
  });
  it("accepts a dotted mask", () => expect(calcIpv4("10.1.2.3/255.255.0.0").cidr).toBe(16));
  it("handles the edges /0, /31 and /32", () => {
    expect(calcIpv4("1.2.3.4/0")).toMatchObject({ network: "0.0.0.0", broadcast: "255.255.255.255", usableHosts: 4294967294 });
    expect(calcIpv4("10.0.0.1/31")).toMatchObject({ firstHost: "10.0.0.0", lastHost: "10.0.0.1", usableHosts: 2 });
    expect(calcIpv4("255.255.255.255/32")).toMatchObject({ firstHost: "255.255.255.255", usableHosts: 1 });
  });
  it.each(["300.1.1.1/24", "10.0.0.1/33", "10.0.0.1", "10.0.0/8", "10.0.0.1/255.0.255.0", ""])("rejects %j", (bad) => {
    expect(() => calcIpv4(bad)).toThrow();
  });
});

describe("IPv6", () => {
  it("splits a /64", () => {
    expect(calcIpv6("2001:db8:abcd:12::1/64")).toMatchObject({
      full: "2001:0db8:abcd:0012:0000:0000:0000:0001",
      network: "2001:db8:abcd:12::",
      lastAddress: "2001:db8:abcd:12:ffff:ffff:ffff:ffff",
      totalAddresses: "18,446,744,073,709,551,616",
    });
  });
  it("compresses the first longest zero run", () => {
    expect(calcIpv6("2001:db8:0:0:1:0:0:1/128").address).toBe("2001:db8::1:0:0:1");
    expect(calcIpv6("::/0")).toMatchObject({ address: "::", lastAddress: "ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff" });
  });
  it("names the scope", () => {
    expect(calcIpv6("fe80::1/10").scope).toContain("Link-local");
    expect(calcIpv6("fd00::1/8").scope).toContain("Unique local");
  });
  it.each(["1::2::3/64", "2001:db8::1/129", "1:2:3/64", "xyz::/64"])("rejects %j", (bad) => {
    expect(() => calcIpv6(bad)).toThrow();
  });
});

describe("VLSM", () => {
  it("places the largest subnet first and never overlaps", () => {
    const rows = vlsm("10.20.0.0/22", [
      { name: "Servers", hosts: 100 },
      { name: "Users", hosts: 400 },
      { name: "Printers", hosts: 20 },
      { name: "WAN", hosts: 2 },
    ]);
    expect(rows.map((r) => `${r.name} ${r.network}/${r.cidr}`)).toEqual([
      "Users 10.20.0.0/23",
      "Servers 10.20.2.0/25",
      "Printers 10.20.2.128/27",
      "WAN 10.20.2.160/30",
    ]);
  });
  it("uses the next size up when hosts plus 2 do not fit", () => {
    expect(vlsm("10.0.0.0/8", [{ name: "a", hosts: 254 }])[0].cidr).toBe(24);
    expect(vlsm("10.0.0.0/8", [{ name: "a", hosts: 255 }])[0].cidr).toBe(23);
  });
  it("says when the network is too small", () => {
    expect(() => vlsm("10.0.0.0/24", [{ name: "big", hosts: 300 }])).toThrow(/No room/);
  });
});

describe("chmod", () => {
  it("round-trips all 4096 modes", () => {
    for (let mode = 0; mode < 4096; mode++) {
      const octal = mode.toString(8).padStart(3, "0");
      expect(toOctal(fromOctal(octal))).toBe(octal);
    }
  });
  it("writes symbolic modes the way ls does", () => {
    expect(toSymbolic(fromOctal("755"))).toBe("-rwxr-xr-x");
    expect(toSymbolic(fromOctal("4755"))).toBe("-rwsr-xr-x");
    expect(toSymbolic(fromOctal("4644"))).toBe("-rwSr--r--");
    expect(toSymbolic(fromOctal("1777"), true)).toBe("drwxrwxrwt");
  });
  it("quotes unsafe paths and stops a leading dash becoming an option", () => {
    expect(chmodCommand(fromOctal("755"), "/var/www", true)).toBe("chmod -R 755 /var/www");
    expect(chmodCommand(fromOctal("644"), "it's here.txt", false)).toBe(`chmod 644 'it'\\''s here.txt'`);
    expect(chmodCommand(fromOctal("644"), "-rf", false)).toBe("chmod 644 -- -rf");
    expect(chmodCommand(fromOctal("644"), "~/my file", false)).toBe("chmod 644 ~/'my file'");
  });
});

describe("hashes and encoders", () => {
  it("md5 matches Node for every length around the block edges", () => {
    for (let n = 0; n < 200; n++) {
      const data = randomBytes(n);
      expect(md5(new Uint8Array(data))).toBe(createHash("md5").update(data).digest("hex"));
    }
  });
  it("round-trips Unicode", () => {
    const text = "zażółć 🔐 key";
    expect(fromBase64(toBase64(text))).toBe(text);
    expect(fromHex(toHex(text))).toBe(text);
    expect(toBase64("hello")).toBe("aGVsbG8=");
  });
  it("explains bad input", () => {
    expect(() => fromBase64("%%%")).toThrow(/Base64/);
    expect(() => fromHex("abc")).toThrow(/even number/);
    expect(() => fromHex("ff")).toThrow(/UTF-8/);
  });
});

describe("password strength", () => {
  it("computes length × log2(pool)", () => {
    expect(analyzePassword("aaaaaaaa").entropyBits).toBeCloseTo(8 * Math.log2(26));
    expect(analyzePassword("aB3!").poolSize).toBe(95);
    expect(analyzePassword("").entropyBits).toBe(0);
  });
  it.each(["qwerty", "letmein", "welcome"])("warns that %s is a common choice", (word) => {
    expect(analyzePassword(word).warnings.join()).toMatch(/common/);
  });
  it("formats long times", () => {
    expect(formatDuration(3600)).toBe("1 hour");
    expect(formatDuration(7.7e17 * 31_557_600)).toBe("about 7.7 × 10^17 years");
    expect(formatDuration(Infinity)).toMatch(/universe/);
  });
});

describe("ports", () => {
  it("matches a number exactly, ranges included", () => {
    expect(searchPorts("22").map((p) => p.service)).toEqual(["SSH"]);
    expect(searchPorts("138").map((p) => p.service)).toEqual(["NetBIOS"]);
    expect(searchPorts("4500").map((p) => p.service)).toEqual(["IKE / IPsec NAT-T"]);
    expect(searchPorts("database").length).toBeGreaterThan(2);
  });
});

describe("transfer time", () => {
  it("divides bits by speed", () => {
    expect(transferSeconds(1, "GB", 1, "Gbps", 1)).toBe(8);
    expect(transferSeconds(50, "GB", 1, "Gbps", 1460 / 1538)).toBeCloseTo(421.4, 1);
    expect(() => transferSeconds(0, "GB", 1, "Gbps", 1)).toThrow();
  });
  it("never shows 60 seconds", () => {
    expect(formatSeconds(119.7)).toBe("2m");
    expect(formatSeconds(59.99)).toBe("1m");
    expect(formatSeconds(90061)).toBe("1d 1h 1m");
  });
});

describe("Worker API", () => {
  const post = (body: string) => app.request("/api/hash", { method: "POST", body, headers: { "content-type": "application/json" } });
  it("hashes text", async () => {
    const res = await post('{"text":"abc"}');
    expect(await res.json()).toEqual({
      md5: createHash("md5").update("abc").digest("hex"),
      sha1: createHash("sha1").update("abc").digest("hex"),
      sha256: createHash("sha256").update("abc").digest("hex"),
      sha512: createHash("sha512").update("abc").digest("hex"),
    });
  });
  it("rejects bad and oversized bodies", async () => {
    expect((await post("nope")).status).toBe(400);
    expect((await post("null")).status).toBe(400);
    expect((await post(JSON.stringify({ text: "x".repeat(200_000) }))).status).toBe(413);
  });
  it("searches ports and returns JSON 404s", async () => {
    expect((await (await app.request("/api/ports?q=ssh")).json()).results.length).toBeGreaterThan(0);
    expect((await app.request("/api/nothing")).status).toBe(404);
  });
});
