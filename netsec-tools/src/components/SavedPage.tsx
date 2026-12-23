import { useSyncExternalStore } from "react";
import { buildHash } from "../lib/link";
import { resultText } from "../lib/result";
import { deleteAllSaved, deleteSaved, getSaved, subscribeSaved } from "../lib/saved";
import { ResultView, downloadText } from "./ResultActions";
import { useToast } from "./Toast";
import { Card, buttonClass, helpClass } from "./ui";

export const useSaved = () => useSyncExternalStore(subscribeSaved, getSaved);

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
};

export function SavedPage() {
  const saved = useSaved();
  const { notify } = useToast();

  const attempt = (action: () => void, done: string) => {
    try {
      action();
      notify(done);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  const downloadAll = () =>
    downloadText(
      `redas23-saved-${new Date().toISOString().slice(0, 10)}.txt`,
      saved.map((s) => `${formatDate(s.savedAt)}\n${resultText(s, window.location.origin)}`).join("\n\n----------\n\n"),
    );

  return (
    <Card
      title="Saved results"
      description="Kept in this browser only. They disappear if you clear your browser data, so download the ones you need."
    >
      {saved.length === 0 ? (
        <p className={helpClass}>Nothing saved yet. Press Save under any result and it appears here.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={downloadAll}>
              Download all
            </button>
          </div>
          <ul className="space-y-3">
            {saved.map((s) => (
              <li key={s.id} className="rounded-lg border border-ink-800">
                <details>
                  <summary className="cursor-pointer px-4 py-3 text-sm text-ink-200">
                    <span className="break-all font-medium">{s.title}</span>
                    <span className="ml-2 text-ink-500">{formatDate(s.savedAt)}</span>
                  </summary>
                  <div className="space-y-4 border-t border-ink-800 p-4">
                    <ResultView result={s} canSave={false} />
                    <div className="flex flex-wrap gap-2">
                      {s.params && (
                        <a className={buttonClass} href={buildHash(s.tool, s.params)}>
                          Open in the calculator
                        </a>
                      )}
                      <button type="button" className={buttonClass} onClick={() => attempt(() => deleteSaved(s.id), "Deleted")}>
                        Delete
                      </button>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <details className="text-sm text-ink-400">
            <summary className="cursor-pointer">Delete everything</summary>
            <button type="button" className={`${buttonClass} mt-2`} onClick={() => attempt(deleteAllSaved, "All saved results deleted")}>
              Yes, delete all {saved.length}
            </button>
          </details>
        </>
      )}
    </Card>
  );
}
