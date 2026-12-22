// Password entropy and crack-time estimates (client side, nothing is sent anywhere).

export interface CrackTime {
  label: string;
  seconds: number;
  display: string;
}

export interface StrengthResult {
  length: number;
  poolSize: number;
  entropyBits: number;
  crackTimes: CrackTime[];
  warnings: string[];
}

const SCENARIOS: { label: string; guessesPerSecond: number }[] = [
  { label: "Online attack, rate-limited (100 guesses/s)", guessesPerSecond: 100 },
  { label: "Offline, slow hash such as bcrypt (10,000/s)", guessesPerSecond: 1e4 },
  { label: "Offline, fast hash such as MD5 on a GPU rig (100 billion/s)", guessesPerSecond: 1e11 },
];

const YEAR_SECONDS = 31_557_600;

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return "longer than the age of the universe";
  if (seconds < 1) return "less than a second";
  const years = seconds / YEAR_SECONDS;
  if (years >= 1e9) {
    const [digits, power] = years.toExponential(1).split("e+");
    return `about ${digits} × 10^${power} years`;
  }
  const units: [string, number][] = [
    ["years", YEAR_SECONDS],
    ["days", 86_400],
    ["hours", 3_600],
    ["minutes", 60],
    ["seconds", 1],
  ];
  for (const [name, size] of units) {
    if (seconds >= size) {
      const n = seconds / size;
      return `${n.toLocaleString("en-GB", { maximumFractionDigits: n < 100 ? 1 : 0 })} ${n === 1 ? name.replace(/s$/, "") : name}`;
    }
  }
  return "less than a second";
}

export function analyzePassword(password: string): StrengthResult {
  const length = [...password].length;
  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^A-Za-z0-9]/.test(password)) poolSize += 33; // printable ASCII symbols
  const entropyBits = length > 0 && poolSize > 0 ? length * Math.log2(poolSize) : 0;

  const warnings: string[] = [];
  if (length > 0 && length < 12) warnings.push("Shorter than 12 characters. Length matters most.");
  if (/(.)\1{2,}/.test(password)) warnings.push("Repeated characters such as 'aaa' add very little.");
  if (/^(password|qwerty|letmein|admin|welcome|iloveyou|123456)/i.test(password)) {
    warnings.push("Starts with a very common password.");
  }
  if (/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf)/i.test(password)) {
    warnings.push("Contains a number or keyboard sequence.");
  }

  const crackTimes = SCENARIOS.map((s) => {
    // On average an attacker finds the password after trying half the keyspace.
    const seconds = Math.pow(2, entropyBits - 1) / s.guessesPerSecond;
    return { label: s.label, seconds, display: formatDuration(seconds) };
  });

  return { length, poolSize, entropyBits, crackTimes, warnings };
}
