export type GreenGlobeShift = "Morning" | "Evening";

export type GreenGlobeDay = {
  Date: string;
  Day: string;
  Driver: string;
  "Employee No": string;
  "Start Location": string;
  "Start Location URL"?: string;
  Distance: number;
  Running: string;
  Stop: string;
  Idle: string;
  Inactive: string;
  "Avg Speed": number;
  "Max Speed": number;
  Duration: string;
  "Approx Toll Cost": number;
  "Start Odometer": number;
  "End Odometer": number;
  "End Location": string;
  "End Location URL"?: string;
};

export type GreenGlobeReport = {
  Month: string;
  Shift: GreenGlobeShift;
  "Time Frame": string;
  Company: string;
  Branch: string;
  Vehicle: string;
  "Vehicle Brand": string;
  "Vehicle Model": string;
  "Vehicle Type": string;
  Driver: string;
  "Employee No": string;
  "IMEI No": string;
  "Start Location": string;
  "Start Location URL"?: string;
  "Start Odometer": number;
  Distance: number;
  "Running V/S Stop": string;
  Running: string;
  Idle: string;
  Stop: string;
  Inactive: string;
  Duration: string;
  "Working Days": number;
  "Max Stoppage": string;
  "No of Idle": number;
  "Avg Speed": number;
  "Max Speed": number;
  "End Odometer": number;
  "End Location": string;
  "End Location URL"?: string;
  "Over speed": number;
  Alerts: number;
  days: GreenGlobeDay[];
};

export type GreenGlobeSummary = Omit<
  GreenGlobeReport,
  "Month" | "No of Idle" | "Over speed" | "Alerts"
> & {
  key: string;
  "No of Idle": number | "--";
};

export type GreenGlobeFilters = {
  shift: string;
  month: string;
  vehicles: string[];
  from?: string;
  to?: string;
  search: string;
};

export const SUMMARY_COLUMNS: { key: keyof GreenGlobeSummary; label: string }[] = [
  { key: "Vehicle", label: "Vehicle" },
  { key: "Vehicle Brand", label: "Vehicle Brand" },
  { key: "Vehicle Model", label: "Vehicle Model" },
  { key: "Vehicle Type", label: "Vehicle Type" },
  { key: "Driver", label: "Driver" },
  { key: "Employee No", label: "Employee No" },
  { key: "IMEI No", label: "IMEI No" },
  { key: "Shift", label: "Shift" },
  { key: "Working Days", label: "Working Days" },
  { key: "Distance", label: "Distance (km)" },
  { key: "Running V/S Stop", label: "Running V/S Stop" },
  { key: "Running", label: "Running (HH:MM:SS)" },
  { key: "Idle", label: "Idle (HH:MM:SS)" },
  { key: "Stop", label: "Stop (HH:MM:SS)" },
  { key: "Inactive", label: "Inactive (HH:MM:SS)" },
  { key: "Duration", label: "Duration (HH:MM:SS)" },
  { key: "Max Stoppage", label: "Max Stoppage" },
  { key: "No of Idle", label: "No of Idle" },
  { key: "Avg Speed", label: "Avg Speed" },
  { key: "Max Speed", label: "Max Speed" },
  { key: "Start Location", label: "Start Location" },
  { key: "Start Odometer", label: "Start Odometer" },
  { key: "End Location", label: "End Location" },
  { key: "End Odometer", label: "End Odometer" },
];

export const DETAIL_COLUMNS: { key: keyof GreenGlobeDay; label: string }[] = [
  { key: "Date", label: "Date" },
  { key: "Day", label: "Day" },
  { key: "Driver", label: "Driver" },
  { key: "Employee No", label: "Employee No" },
  { key: "Start Location", label: "Start Location" },
  { key: "Distance", label: "Distance (km)" },
  { key: "Running", label: "Running (HH:MM:SS)" },
  { key: "Stop", label: "Stop (HH:MM:SS)" },
  { key: "Idle", label: "Idle (HH:MM:SS)" },
  { key: "Inactive", label: "Inactive (HH:MM:SS)" },
  { key: "Avg Speed", label: "Avg Speed" },
  { key: "Max Speed", label: "Max Speed" },
  { key: "Duration", label: "Duration (HH:MM:SS)" },
  { key: "Approx Toll Cost", label: "Approx Toll Cost" },
  { key: "Start Odometer", label: "Start Odometer" },
  { key: "End Odometer", label: "End Odometer" },
  { key: "End Location", label: "End Location" },
];

type DurationKey = "Running" | "Idle" | "Stop" | "Inactive" | "Duration";

export function toSeconds(value: string) {
  const parts = String(value || "").split(":").map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export function formatSeconds(total: number) {
  const t = Math.max(0, Math.round(total));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function formatGreenGlobeDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

export function toIsoDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatGreenGlobeMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function runningVsStop(running: number, stop: number) {
  const total = running + stop;
  const pct = total ? Math.round((running / total) * 100) : 0;
  return `${pct.toFixed(2)}% - ${(total ? 100 - pct : 0).toFixed(2)}%`;
}

function avgSpeed(distance: number, running: number) {
  return running ? Math.round(distance / (running / 3600)) : 0;
}

function isWorkingDay(day: GreenGlobeDay) {
  return day.Distance > 0 || toSeconds(day.Running) > 0;
}

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[\s_-]+/g, "");
}

type Slice = { report: GreenGlobeReport; days: GreenGlobeDay[]; full: boolean };

function sliceTotals(slice: Slice) {
  const { report, days, full } = slice;
  if (full) {
    return {
      distance: report.Distance,
      running: toSeconds(report.Running),
      idle: toSeconds(report.Idle),
      stop: toSeconds(report.Stop),
      inactive: toSeconds(report.Inactive),
      duration: toSeconds(report.Duration),
      workingDays: report["Working Days"],
      maxSpeed: report["Max Speed"],
    };
  }
  const sum = (key: DurationKey) =>
    days.reduce((s, d) => s + toSeconds(d[key]), 0);
  return {
    distance: days.reduce((s, d) => s + d.Distance, 0),
    running: sum("Running"),
    idle: sum("Idle"),
    stop: sum("Stop"),
    inactive: sum("Inactive"),
    duration: sum("Duration"),
    workingDays: days.filter(isWorkingDay).length,
    maxSpeed: Math.max(0, ...days.map((d) => d["Max Speed"])),
  };
}

/** One summary row per vehicle and shift for the selected filters. */
export function buildGreenGlobeSummaries(
  reports: GreenGlobeReport[],
  filters: GreenGlobeFilters
): GreenGlobeSummary[] {
  const q = normalizeSearch(filters.search);
  const groups = new Map<string, Slice[]>();

  for (const report of reports) {
    if (filters.shift !== "All" && report.Shift !== filters.shift) continue;
    if (filters.month !== "All" && report.Month !== filters.month) continue;
    if (filters.vehicles.length && !filters.vehicles.includes(report.Vehicle)) continue;
    if (q && !normalizeSearch(report.Vehicle).includes(q)) continue;

    const days = report.days.filter(
      (d) => (!filters.from || d.Date >= filters.from) && (!filters.to || d.Date <= filters.to)
    );
    if (!days.length) continue;

    const key = `${report.Vehicle}|${report.Shift}`;
    const slice = { report, days, full: days.length === report.days.length };
    const list = groups.get(key);
    if (list) list.push(slice);
    else groups.set(key, [slice]);
  }

  const summaries: GreenGlobeSummary[] = [];
  for (const [key, slices] of groups) {
    slices.sort((a, b) => a.report.Month.localeCompare(b.report.Month));
    const first = slices[0];
    const last = slices[slices.length - 1];
    const base = first.report;
    const days = slices.flatMap((s) => s.days);
    const totals = slices.map(sliceTotals);
    const add = (k: keyof (typeof totals)[number]) =>
      totals.reduce((s, t) => s + t[k], 0);

    const distance = round2(add("distance"));
    const running = add("running");
    const stop = add("stop");
    const allFull = slices.every((s) => s.full);
    const single = slices.length === 1 && first.full;

    summaries.push({
      key,
      Shift: base.Shift,
      "Time Frame": base["Time Frame"],
      Company: base.Company,
      Branch: base.Branch,
      Vehicle: base.Vehicle,
      "Vehicle Brand": base["Vehicle Brand"],
      "Vehicle Model": base["Vehicle Model"],
      "Vehicle Type": base["Vehicle Type"],
      Driver: base.Driver,
      "Employee No": base["Employee No"],
      "IMEI No": base["IMEI No"],
      "Start Location": first.full ? base["Start Location"] : days[0]["Start Location"],
      "Start Location URL": first.full
        ? base["Start Location URL"]
        : days[0]["Start Location URL"],
      "Start Odometer": first.full ? base["Start Odometer"] : days[0]["Start Odometer"],
      Distance: distance,
      "Running V/S Stop": single ? base["Running V/S Stop"] : runningVsStop(running, stop),
      Running: formatSeconds(running),
      Idle: formatSeconds(add("idle")),
      Stop: formatSeconds(stop),
      Inactive: formatSeconds(add("inactive")),
      Duration: formatSeconds(add("duration")),
      "Working Days": add("workingDays"),
      "Max Stoppage": allFull
        ? formatSeconds(Math.max(...slices.map((s) => toSeconds(s.report["Max Stoppage"]))))
        : "--",
      "No of Idle": allFull
        ? slices.reduce((s, x) => s + x.report["No of Idle"], 0)
        : "--",
      "Avg Speed": single ? base["Avg Speed"] : avgSpeed(distance, running),
      "Max Speed": Math.max(...totals.map((t) => t.maxSpeed)),
      "End Odometer": last.full
        ? last.report["End Odometer"]
        : days[days.length - 1]["End Odometer"],
      "End Location": last.full
        ? last.report["End Location"]
        : days[days.length - 1]["End Location"],
      "End Location URL": last.full
        ? last.report["End Location URL"]
        : days[days.length - 1]["End Location URL"],
      days,
    });
  }

  return summaries.sort(
    (a, b) =>
      a.Vehicle.localeCompare(b.Vehicle) ||
      (a.Shift === b.Shift ? 0 : a.Shift === "Morning" ? -1 : 1)
  );
}

export function buildGreenGlobeTotals(rows: GreenGlobeSummary[]) {
  const sum = (key: DurationKey) =>
    rows.reduce((s, r) => s + toSeconds(r[key]), 0);
  const running = sum("Running");
  const idle = sum("Idle");
  return [
    { label: "Distance (km)", value: round2(rows.reduce((s, r) => s + r.Distance, 0)).toFixed(2) },
    { label: "Running", value: formatSeconds(running) },
    { label: "Idle", value: formatSeconds(idle) },
    { label: "Stop", value: formatSeconds(sum("Stop")) },
    { label: "Inactive", value: formatSeconds(sum("Inactive")) },
    { label: "Work Duration", value: formatSeconds(running + idle) },
    { label: "Vehicles", value: String(new Set(rows.map((r) => r.Vehicle)).size) },
  ];
}

export function detailValue(day: GreenGlobeDay, key: keyof GreenGlobeDay) {
  return key === "Date" ? formatGreenGlobeDate(day.Date) : day[key] ?? "";
}

/** Value colours used in the source Travel Summary workbooks. */
export const GREEN_GLOBE_COLORS: Record<string, string> = {
  Running: "#008000",
  Stop: "#FF0000",
  Idle: "#FF6600",
  Inactive: "#0000FF",
  "Max Speed": "#FF0000",
  "Start Location": "#0000FF",
  "End Location": "#0000FF",
};

export function locationUrl(
  row: GreenGlobeDay | GreenGlobeSummary,
  key: string
): string | undefined {
  if (key !== "Start Location" && key !== "End Location") return undefined;
  const url = row[`${key} URL`];
  if (!row[key] || !url || !/^https?:\/\//i.test(url)) return undefined;
  // The source workbooks use 0.0,0.0 when no coordinates were recorded.
  return /[?&]q=0(\.0+)?,0(\.0+)?$/.test(url) ? undefined : url;
}
