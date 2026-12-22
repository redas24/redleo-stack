import { useEffect, useState } from "react";
import { ToastProvider } from "./components/Toast";
import { SubnetCalc } from "./components/SubnetCalc";
import { ChmodCalc } from "./components/ChmodCalc";
import { EntropyTool } from "./components/EntropyTool";
import { HashTool } from "./components/HashTool";
import { PortsTool } from "./components/PortsTool";
import { TransferCalc } from "./components/TransferCalc";

const TOOLS = [
  { id: "subnet", label: "Subnet calculator", Component: SubnetCalc },
  { id: "chmod", label: "Linux chmod", Component: ChmodCalc },
  { id: "password", label: "Password strength", Component: EntropyTool },
  { id: "hash", label: "Hashes & encoders", Component: HashTool },
  { id: "ports", label: "Port reference", Component: PortsTool },
  { id: "transfer", label: "Transfer time", Component: TransferCalc },
] as const;

type ToolId = (typeof TOOLS)[number]["id"];

function toolFromAddress(): ToolId {
  const id = window.location.hash.slice(1);
  return TOOLS.find((t) => t.id === id)?.id ?? "subnet";
}

export default function App() {
  // The open tool lives in the address (/#chmod), so a tool can be bookmarked or shared.
  const [current, setCurrent] = useState<ToolId>(toolFromAddress);
  useEffect(() => {
    const onChange = () => setCurrent(toolFromAddress());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const active = TOOLS.find((t) => t.id === current) ?? TOOLS[0];
  const ActiveTool = active.Component;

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
            <ul className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
              {TOOLS.map((t) => (
                <li key={t.id} className="shrink-0">
                  <a
                    href={`#${t.id}`}
                    aria-current={current === t.id ? "page" : undefined}
                    className={`block whitespace-nowrap rounded-md border px-3 py-2 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-term-500 ${
                      current === t.id
                        ? "border-term-500/60 bg-term-500/10 text-term-300"
                        : "border-transparent text-ink-400 hover:border-ink-700 hover:text-ink-200"
                    }`}
                  >
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <main className="min-w-0 flex-1">
            <ActiveTool />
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
