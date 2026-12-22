// Common TCP/UDP ports with short security notes.

export interface PortEntry {
  port: string;
  proto: "TCP" | "UDP" | "TCP/UDP";
  service: string;
  note: string;
}

export const PORTS: PortEntry[] = [
  { port: "20", proto: "TCP", service: "FTP data", note: "Cleartext file transfer. Use SFTP (22) or FTPS instead." },
  { port: "21", proto: "TCP", service: "FTP control", note: "Sends passwords in cleartext. Avoid exposing." },
  { port: "22", proto: "TCP", service: "SSH", note: "Encrypted remote shell. Use keys, disable password login, limit by IP or VPN." },
  { port: "23", proto: "TCP", service: "Telnet", note: "Cleartext remote login. Never expose to a network you do not control." },
  { port: "25", proto: "TCP", service: "SMTP", note: "Server-to-server mail. Watch for open relays." },
  { port: "53", proto: "TCP/UDP", service: "DNS", note: "Name resolution. Restrict recursion; consider DNS over TLS (853)." },
  { port: "67/68", proto: "UDP", service: "DHCP server/client", note: "Rogue DHCP servers can redirect traffic. Use DHCP snooping on switches." },
  { port: "69", proto: "UDP", service: "TFTP", note: "No authentication. Used for device config on LANs only." },
  { port: "80", proto: "TCP", service: "HTTP", note: "Cleartext web. Redirect everything to HTTPS." },
  { port: "110", proto: "TCP", service: "POP3", note: "Cleartext mail retrieval. Use POP3S (995)." },
  { port: "111", proto: "TCP/UDP", service: "RPC portmapper", note: "Legacy NFS helper. Block from untrusted networks." },
  { port: "123", proto: "UDP", service: "NTP", note: "Time sync. An open server can be abused for amplified DDoS." },
  { port: "135", proto: "TCP", service: "MS RPC", note: "Windows RPC endpoint mapper. Never expose." },
  { port: "137-139", proto: "TCP/UDP", service: "NetBIOS", note: "Legacy Windows name and session service. Block at the edge." },
  { port: "143", proto: "TCP", service: "IMAP", note: "Cleartext mail access. Use IMAPS (993)." },
  { port: "161", proto: "UDP", service: "SNMP", note: "v1/v2c community strings are cleartext. Use SNMPv3." },
  { port: "389", proto: "TCP", service: "LDAP", note: "Directory queries, often cleartext. Use LDAPS (636)." },
  { port: "443", proto: "TCP", service: "HTTPS", note: "TLS web traffic. Keep certificates and TLS versions current." },
  { port: "445", proto: "TCP", service: "SMB", note: "Common ransomware and worm target. Never expose to the internet." },
  { port: "465", proto: "TCP", service: "SMTPS", note: "Mail submission over implicit TLS." },
  { port: "500/4500", proto: "UDP", service: "IKE / IPsec NAT-T", note: "IPsec VPN key exchange and tunnels." },
  { port: "514", proto: "UDP", service: "Syslog", note: "Cleartext logs. Prefer TLS syslog (6514)." },
  { port: "587", proto: "TCP", service: "SMTP submission", note: "Authenticated mail submission with STARTTLS." },
  { port: "636", proto: "TCP", service: "LDAPS", note: "LDAP over TLS." },
  { port: "993", proto: "TCP", service: "IMAPS", note: "IMAP over TLS." },
  { port: "995", proto: "TCP", service: "POP3S", note: "POP3 over TLS." },
  { port: "1194", proto: "UDP", service: "OpenVPN", note: "Default OpenVPN port. Keep the server patched." },
  { port: "1433", proto: "TCP", service: "MS SQL Server", note: "Database. Never expose to the internet." },
  { port: "1521", proto: "TCP", service: "Oracle listener", note: "Database listener. Restrict to application hosts." },
  { port: "1723", proto: "TCP", service: "PPTP", note: "Broken cryptography (MS-CHAPv2). Avoid; use WireGuard or IKEv2." },
  { port: "1812-1813", proto: "UDP", service: "RADIUS", note: "AAA for Wi-Fi and VPN. Use a shared secret and restrict sources." },
  { port: "2049", proto: "TCP/UDP", service: "NFS", note: "Network file system. Restrict by IP and use Kerberos where possible." },
  { port: "3306", proto: "TCP", service: "MySQL / MariaDB", note: "Database. Bind to localhost or a private network." },
  { port: "3389", proto: "TCP", service: "RDP", note: "Heavy brute-force target. Put behind VPN and enable NLA." },
  { port: "5060", proto: "TCP/UDP", service: "SIP", note: "VoIP signalling. Often abused for toll fraud." },
  { port: "5432", proto: "TCP", service: "PostgreSQL", note: "Database. Restrict pg_hba.conf and firewall rules." },
  { port: "5900", proto: "TCP", service: "VNC", note: "Often weak authentication. Tunnel over SSH or VPN." },
  { port: "6379", proto: "TCP", service: "Redis", note: "Often runs without auth. Never expose." },
  { port: "8080", proto: "TCP", service: "HTTP alternate", note: "Dev servers and proxies. Do not leave debug servers open." },
  { port: "8443", proto: "TCP", service: "HTTPS alternate", note: "Admin panels often use this port. Restrict access." },
  { port: "9100", proto: "TCP", service: "Printer raw (JetDirect)", note: "Unauthenticated printing. Keep on the LAN." },
  { port: "27017", proto: "TCP", service: "MongoDB", note: "Historically exposed without auth. Never expose." },
  { port: "51820", proto: "UDP", service: "WireGuard", note: "Modern VPN. Only answers valid, key-authenticated packets." },
];

/** A number matches exact ports and ranges (138 finds 137-139). Anything else searches all the text. */
export function searchPorts(query: string): PortEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return PORTS;
  if (/^\d+$/.test(q)) {
    const n = Number(q);
    const exact = PORTS.filter((p) =>
      p.port.split("/").some((part) => {
        const [from, to = from] = part.split("-").map(Number);
        return n >= from && n <= to;
      }),
    );
    if (exact.length) return exact;
    return PORTS.filter((p) => p.port.includes(q));
  }
  return PORTS.filter((p) => `${p.port} ${p.proto} ${p.service} ${p.note}`.toLowerCase().includes(q));
}
