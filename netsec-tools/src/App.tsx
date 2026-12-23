import { useEffect, useState, type ComponentType } from "react";
import { ToastProvider } from "./components/Toast";
import { Ipv4Tool, Ipv6Tool, VlsmTool } from "./components/SubnetTools";
import { ChmodCalc } from "./components/ChmodCalc";
import { CronTool } from "./components/CronTool";
import { EntropyTool } from "./components/EntropyTool";
import { EncodeTool, HashTool } from "./components/HashTool";
import { PortsTool } from "./components/PortsTool";
import { SavedPage, useSaved } from "./components/SavedPage";
import { TransferCalc } from "./components/TransferCalc";
import { UmaskTool } from "./components/UmaskTool";
import { selectClass } from "./components/ui";
import { parseHash, type ToolProps } from "./lib/link";

interface Tool {
  id: string; // also the address: /#subnet
  label: string;
  Component: ComponentType<ToolProps>;
}

// To add a tool, add one line to a section. The menu and the address follow from this list.
const SECTIONS: { title: string; tools: Tool[] }[] = [
  {
    title: "Network",
    tools: [
      { id: "subnet", label: "IPv4 subnet", Component: Ipv4Tool },
      { id: "ipv6", label: "IPv6 subnet", Component: Ipv6Tool },
      { id: "vlsm", label: "VLSM planner", Component: VlsmTool },
      { id: "ports", label: "Port reference", Component: PortsTool },
      { id: "transfer", label: "Transfer time", Component: TransferCalc },
    ],
  },
  {
    title: "Security",
    tools: [
      { id: "password", label: "Password strength", Component: EntropyTool },
      { id: "hash", label: "Hash generator", Component: HashTool },
      { id: "encode", label: "Base64 and hex", Component: EncodeTool },
    ],
  },
  {
    title: "Linux",
    tools: [
      { id: "chmod", label: "Permissions (chmod)", Component: ChmodCalc },
      { id: "umask", label: "Umask", Component: UmaskTool },
      { id: "cron", label: "Cron schedule", Component: CronTool },
    ],
  },
  { title: "My results", tools: [{ id: "saved", label: "Saved", Component: SavedPage }] },
];

const TOOLS = SECTIONS.flatMap((s) => s.tools);

export default function App() {
  // The open tool and its inputs live in the address, so any result can be bookmarked or sent.
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const { id, params } = parseHash(hash);
  const active = TOOLS.find((t) => t.id === id) ?? TOOLS[0];
  const savedCount = useSaved().length;
  const labelOf = (t: Tool) => (t.id === "saved" && savedCount > 0 ? `${t.label} (${savedCount})` : t.label);

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col text-ink-200">
        <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-950/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
            <a href="/" className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-term-500/15 font-mono text-sm text-term-400 ring-1 ring-term-500/40">
                {">_"}
              </span>
              <span>
                <span className="block font-mono text-base font-semibold text-ink-100">Redas23 NetSec Tools</span>
                <span className="block text-xs text-ink-500">Network, security and Linux calculators</span>
              </span>
            </a>
            <a href="https://redas23.com" className="text-sm text-ink-400 hover:text-term-300">
              redas23.com
            </a>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row">
          <nav aria-label="Tools" className="md:w-56 md:shrink-0">
            {/* Phones get one drop-down list, wider screens get the full menu. */}
            <select
              className={`${selectClass} md:hidden`}
              aria-label="Choose a tool"
              value={active.id}
              onChange={(e) => (window.location.hash = e.target.value)}
            >
              {SECTIONS.map((s) => (
                <optgroup key={s.title} label={s.title}>
                  {s.tools.map((t) => (
                    <option key={t.id} value={t.id}>
                      {labelOf(t)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="hidden space-y-5 md:block">
              {SECTIONS.map((s) => (
                <div key={s.title}>
                  <h2 className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-ink-500">{s.title}</h2>
                  <ul className="space-y-1">
                    {s.tools.map((t) => (
                      <li key={t.id}>
                        <a
                          href={`#${t.id}`}
                          aria-current={active.id === t.id ? "page" : undefined}
                          className={`block rounded-md border px-3 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-term-500 ${
                            active.id === t.id
                              ? "border-term-500/60 bg-term-500/10 text-term-300"
                              : "border-transparent text-ink-400 hover:border-ink-700 hover:text-ink-200"
                          }`}
                        >
                          {labelOf(t)}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </nav>

          <main className="min-w-0 flex-1">
            {/* The key restarts the tool when a link with other inputs is opened. */}
            <active.Component key={hash} params={params} />
          </main>
        </div>

        <footer className="border-t border-ink-800 py-6 text-center text-xs text-ink-500">
          <p>
            © {new Date().getFullYear()}{" "}
            <a href="https://redas23.com" className="underline hover:text-term-300">
              redas23.com
            </a>{" "}
            · Redas23 NetSec Tools · Every calculation runs in your browser.
          </p>
        </footer>
      </div>
    </ToastProvider>
  );
}
