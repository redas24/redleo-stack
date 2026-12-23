// Reads a crontab schedule the way cron (Vixie cron, cronie) does, explains it and finds the next runs.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const CRON_MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

interface FieldSpec {
  name: string;
  min: number;
  max: number;
  /** Three-letter names cron accepts; the first one stands for `min`. */
  words?: string[];
}

const short = (names: string[]) => names.map((n) => n.slice(0, 3).toLowerCase());
const FIELDS: FieldSpec[] = [
  { name: "Minute", min: 0, max: 59 },
  { name: "Hour", min: 0, max: 23 },
  { name: "Day of month", min: 1, max: 31 },
  { name: "Month", min: 1, max: 12, words: short(MONTHS) },
  { name: "Day of week", min: 0, max: 7, words: short(DAYS) }, // 0 and 7 are both Sunday
];

export interface CronSchedule {
  minutes: number[];
  hours: number[];
  days: number[];
  months: number[];
  weekdays: number[];
  /** Cron treats a day field that starts with "*" as "no limit" when it combines the two day fields. */
  dayStar: boolean;
  weekdayStar: boolean;
}

function parseNumber(text: string, spec: FieldSpec): number {
  const word = spec.words?.indexOf(text.toLowerCase()) ?? -1;
  if (word >= 0) return spec.min + word;
  const n = Number(text);
  if (!/^\d+$/.test(text) || n < spec.min || n > spec.max) {
    throw new Error(`${spec.name}: "${text}" is not valid. Use ${spec.min} to ${spec.max}.`);
  }
  return n;
}

function parseField(text: string, spec: FieldSpec): number[] {
  const found = new Set<number>();
  for (const part of text.split(",")) {
    const [range, stepText, extra] = part.split("/");
    if (!range || extra !== undefined || stepText === "") throw new Error(`${spec.name}: "${part}" is not valid.`);
    const ends = range.split("-");
    if (ends.length > 2) throw new Error(`${spec.name}: "${range}" is not a valid range.`);
    let from: number;
    let to: number;
    if (range === "*") {
      [from, to] = [spec.min, spec.max];
    } else {
      from = parseNumber(ends[0], spec);
      to = ends.length === 2 ? parseNumber(ends[1], spec) : from;
      if (from > to) throw new Error(`${spec.name}: the range "${range}" goes backwards. Split it in two with a comma.`);
      if (stepText !== undefined && ends.length === 1) {
        throw new Error(`${spec.name}: "${part}" does not work in every cron. Write a range, for example ${from}-${spec.max}/${stepText}.`);
      }
    }
    const step = stepText === undefined ? 1 : Number(stepText);
    if (!Number.isInteger(step) || step < 1 || !/^\d+$/.test(stepText ?? "1")) {
      throw new Error(`${spec.name}: the step "/${stepText}" must be a whole number, at least 1.`);
    }
    for (let n = from; n <= to; n += step) found.add(n);
  }
  return [...found].sort((a, b) => a - b);
}

export function parseCron(input: string): CronSchedule {
  const text = input.trim();
  if (text.startsWith("@")) {
    const macro = CRON_MACROS[text.toLowerCase()];
    if (text.toLowerCase() === "@reboot") throw new Error("@reboot runs once each time the computer starts, so it has no times to show.");
    if (!macro) throw new Error(`"${text}" is not a shortcut cron knows. Try @hourly, @daily, @weekly, @monthly or @yearly.`);
    return parseCron(macro);
  }
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length !== 5) {
    throw new Error(`A schedule has 5 parts: minute, hour, day of month, month, day of week. This one has ${parts.length}.`);
  }
  const [minutes, hours, days, months, weekdays] = parts.map((p, i) => parseField(p, FIELDS[i]));
  return {
    minutes,
    hours,
    days,
    months,
    weekdays: [...new Set(weekdays.map((d) => d % 7))].sort((a, b) => a - b),
    dayStar: parts[2].startsWith("*"),
    weekdayStar: parts[4].startsWith("*"),
  };
}

function dayMatches(s: CronSchedule, date: Date): boolean {
  if (!s.months.includes(date.getMonth() + 1)) return false;
  const day = s.days.includes(date.getDate());
  const weekday = s.weekdays.includes(date.getDay());
  // Cron's surprising rule: when both day fields are limited, either one is enough.
  return s.dayStar || s.weekdayStar ? day && weekday : day || weekday;
}

/** The next runs after `from`, in the local time zone. Empty when the date never exists, such as 30 February. */
export function nextRuns(s: CronSchedule, from: Date, count: number): Date[] {
  const runs: Date[] = [];
  // 29 February can be 8 years away (around 2100), so look a little further than that.
  for (let offset = 0; offset < 366 * 9 && runs.length < count; offset++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    if (!dayMatches(s, day)) continue;
    for (const hour of s.hours) {
      for (const minute of s.minutes) {
        const run = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
        // When the clocks go forward, one hour does not exist. Do not show a made-up time.
        if (run.getHours() !== hour || run <= from) continue;
        runs.push(run);
        if (runs.length === count) return runs;
      }
    }
  }
  return runs;
}

// ---------- Plain English ----------

const two = (n: number) => String(n).padStart(2, "0");

function join(items: string[], word = "and"): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${word} ${items[items.length - 1]}`;
}

/** 1,2,3,4,5,9 becomes "1 to 5 and 9". */
function list(values: number[], name: (n: number) => string): string {
  const parts: string[] = [];
  for (let i = 0; i < values.length; ) {
    let j = i;
    while (values[j + 1] === values[j] + 1) j++;
    if (j - i >= 2) parts.push(`${name(values[i])} to ${name(values[j])}`);
    else for (let k = i; k <= j; k++) parts.push(name(values[k]));
    i = j + 1;
  }
  return join(parts);
}

/** The step when the values are 0, n, 2n and so on through the whole cycle, otherwise null. */
function evenStep(values: number[], cycle: number): number | null {
  const step = cycle / values.length;
  return Number.isInteger(step) && step > 1 && values.length > 1 && values.every((v, i) => v === i * step) ? step : null;
}

function describeTime({ minutes, hours }: CronSchedule): string {
  if (minutes.length * hours.length <= 6) {
    return `At ${join(hours.flatMap((h) => minutes.map((m) => `${two(h)}:${two(m)}`)))}`;
  }
  const minuteStep = evenStep(minutes, 60);
  const hourStep = evenStep(hours, 24);
  if (minutes.length === 1 && hourStep) return `Every ${hourStep} hours, at minute ${minutes[0]}`;

  const often = minutes.length === 60 ? "Every minute" : minuteStep ? `Every ${minuteStep} minutes` : null;
  const start = often ?? `At minute ${list(minutes, String)}`;
  if (hours.length === 24) return often ?? `${start} of every hour`;
  const unbroken = hours[hours.length - 1] - hours[0] === hours.length - 1;
  if (unbroken) return `${start}${often ? "" : " of each hour"}, from ${two(hours[0])}:00 to ${two(hours[hours.length - 1])}:59`;
  return `${start}${often ? "" : " of each hour"}, in the hours starting ${join(hours.map((h) => `${two(h)}:00`))}`;
}

export function describeCron(s: CronSchedule): string {
  const allDays = s.days.length === 31;
  const allWeekdays = s.weekdays.length === 7;
  const day = `on day ${list(s.days, String)} of the month`;
  const weekday = `on ${list(s.weekdays, (d) => DAYS[d])}`;
  const either = !s.dayStar && !s.weekdayStar;

  let days = "";
  if (either) days = allDays || allWeekdays ? "every day" : `${day}, and also ${weekday}`;
  else if (!allDays && !allWeekdays) days = `${day}, but only ${weekday}`;
  else if (!allDays) days = day;
  else if (!allWeekdays) days = weekday;

  const time = describeTime(s);
  if (!days && s.months.length === 12 && /^At \d\d:/.test(time)) days = "every day";
  const months = s.months.length === 12 ? "" : `in ${list(s.months, (m) => MONTHS[m - 1])}`;
  return `${[time, days, months].filter(Boolean).join(", ")}.`;
}

/** The line for `crontab -e`. In a crontab an unescaped % means "new line", so it needs a backslash. */
export function crontabLine(schedule: string, command: string): string {
  const oneLine = command.trim().replace(/\s*\n\s*/g, " ");
  return `${schedule.trim().replace(/\s+/g, " ")} ${oneLine.replace(/(?<!\\)%/g, "\\%") || "/path/to/command"}`;
}
