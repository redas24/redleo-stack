import { useToast } from "./Toast";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const { notify } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      notify("Copied to clipboard");
    } catch {
      notify("Copy failed. Select the text and copy it by hand.");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 rounded-md border border-ink-700 px-2.5 py-1 text-xs font-medium text-ink-300 transition hover:border-term-500 hover:text-term-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-term-500"
    >
      {label}
    </button>
  );
}
