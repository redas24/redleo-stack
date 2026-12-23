import { useMemo, useState } from "react";
import { crontabLine, describeCron, nextRuns, parseCron } from "../lib/cron";
import type { ToolProps } from "../lib/link";
import type { Result } from "../lib/result";
import { ResultView } from "./ResultActions";
import { Card, ErrorBox, Field, buttonClass, helpClass, inputClass, labelClass, safe } from "./ui";

const PRESETS = [
  { label: "Every 5 minutes", value: "*/5 * * * *" },
  { label: "Every hour", value: "0 * * * *" },
  { label: "Every day at 03:00", value: "0 3 * * *" },
  { label: "Monday to Friday at 08:00", value: "0 8 * * 1-5" },
  { label: "Every Sunday at 18:00", value: "0 18 * * 0" },
  { label: "First day of the month", value: "0 0 1 * *" },
];

const formatRun = (date: Date) =>
  date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function CronTool({ params }: ToolProps) {
  const [schedule, setSchedule] = useState(params.get("s") ?? "0 8 * * 1-5");
  const [command, setCommand] = useState(params.get("cmd") ?? "/home/user/backup.sh");

  const { data, error } = useMemo(
    () =>
      safe(() => {
        const parsed = parseCron(schedule);
        return { meaning: describeCron(parsed), runs: nextRuns(parsed, new Date(), 5), bothDays: !parsed.dayStar && !parsed.weekdayStar };
      }),
    [schedule],
  );

  const line = crontabLine(schedule, command);
  const result: Result | null = data && {
    tool: "cron",
    title: `Cron schedule ${schedule.trim()}`,
    params: [["s", schedule.trim()], ["cmd", command.trim()]],
    rows: [
      { label: "Meaning", value: data.meaning },
      { label: "Crontab line", value: line },
    ],
  };

  return (
    <Card title="Cron calculator" description="Explains a crontab schedule, shows the next runs and writes the line for you.">
      <Field label="Schedule: minute, hour, day of month, month, day of week">
        <input className={inputClass} value={schedule} onChange={(e) => setSchedule(e.target.value)} spellCheck={false} placeholder="0 8 * * 1-5 or @daily" />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
        {PRESETS.map((p) => (
          <button key={p.value} type="button" className={buttonClass} onClick={() => setSchedule(p.value)}>
            {p.label}
          </button>
        ))}
      </div>
      <Field label="Command to run">
        <input className={inputClass} value={command} onChange={(e) => setCommand(e.target.value)} spellCheck={false} placeholder="/home/user/backup.sh" />
      </Field>
      <ErrorBox message={error} />
      {data && result && (
        <>
          <ResultView result={result} />
          <div>
            <h3 className={labelClass}>Next runs</h3>
            {data.runs.length ? (
              <ol className="space-y-1 font-mono text-sm text-ink-200">
                {data.runs.map((r) => (
                  <li key={r.getTime()}>{formatRun(r)}</li>
                ))}
              </ol>
            ) : (
              <p className={helpClass}>Never. That date does not exist, for example 30 February.</p>
            )}
            <p className={`${helpClass} mt-2`}>
              Times use this device's time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Cron uses the server's, which can differ. Check it
              there with <code className="font-mono text-ink-300">timedatectl</code>.
            </p>
          </div>
          {data.bothDays && (
            <p className={helpClass}>
              You limited both the day of month and the day of week. Cron then runs when either one matches, not only when both do.
            </p>
          )}
        </>
      )}
      <p className={helpClass}>
        Add the line with <code className="font-mono text-ink-300">crontab -e</code>. Cron searches only a few folders for commands, so write full paths
        such as <code className="font-mono text-ink-300">/usr/bin/docker</code>.
      </p>
    </Card>
  );
}
