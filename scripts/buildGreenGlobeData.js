/**
 * Build Green Globe (Vadodara) Travel Summary data from shift-wise Excel files.
 *
 * Usage:
 *   node scripts/buildGreenGlobeData.js <folder-with-xlsx>
 *
 * Files must contain _MOR_ or _EVE_ in their name. Each file is stored as one
 * month + shift report. Days outside that month (the extra 1st-of-next-month
 * row in evening files) are dropped and subtracted from the monthly totals.
 * Only data/greenglobe/travelSummary.json is written.
 */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const OUT_FILE = path.join(__dirname, '..', 'data', 'greenglobe', 'travelSummary.json');

const str = (v) => (v == null ? '' : String(v).trim());
const num = (v) => {
  const n = Number(str(v));
  return Number.isFinite(n) ? n : 0;
};
const round2 = (n) => Math.round(n * 100) / 100;

function toSec(v) {
  const parts = str(v).split(':').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

function fromSec(total) {
  const t = Math.max(0, Math.round(total));
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

function isoDate(v) {
  const m = str(v).match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

function sheetRows(ws) {
  return XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: null, blankrows: true });
}

function linkAt(ws, row, col) {
  const origin = XLSX.utils.decode_range(ws['!ref']).s;
  const cell = ws[XLSX.utils.encode_cell({ r: origin.r + row, c: origin.c + col })];
  const target = cell && cell.l && cell.l.Target;
  return target && /^https?:\/\//i.test(target) ? target : '';
}

function isWorkingDay(day) {
  return day.Distance > 0 || toSec(day.Running) > 0;
}

function parseWorkbook(filePath) {
  const name = path.basename(filePath);
  const shift = /_MOR_/i.test(name) ? 'Morning' : /_EVE_/i.test(name) ? 'Evening' : null;
  if (!shift) throw new Error(`Cannot tell shift from file name: ${name}`);

  const wb = XLSX.readFile(filePath);
  const summarySheet = wb.Sheets[wb.SheetNames[0]];
  const summary = sheetRows(summarySheet);
  const duration = str(summary[1] && summary[1][0]);
  const m = duration.match(/from (\d{2}-\d{2}-\d{4}) to (\d{2}-\d{2}-\d{4}).*Time Frame\s*:\s*([^\]]+)/i);
  if (!m) throw new Error(`Unexpected duration header in ${name}: ${duration}`);
  const month = isoDate(m[1]).slice(0, 7);
  const timeFrame = m[3].trim();

  const kpis = {};
  for (const r of summary.slice(4)) if (str(r[0])) kpis[str(r[0])] = str(r[1]);

  const detailByVehicle = new Map();
  for (const sn of wb.SheetNames.slice(1)) {
    const ws = wb.Sheets[sn];
    const rows = sheetRows(ws);
    const vehicle = str(rows[1] && rows[1][0]);
    const days = [];
    for (const [i, r] of rows.entries()) {
      if (i < 5) continue;
      const date = isoDate(r[7]);
      if (!str(r[3]) || !date) continue;
      const startOdo = num(r[20]);
      const endOdo = num(r[21]);
      days.push({
        Date: date,
        Day: str(r[8]),
        Driver: str(r[9]),
        'Employee No': str(r[10]),
        'Start Location': str(r[11]),
        'Start Location URL': linkAt(ws, i, 11),
        Distance: round2(endOdo - startOdo),
        Running: str(r[12]),
        Stop: str(r[13]),
        Idle: str(r[14]),
        Inactive: str(r[15]),
        'Avg Speed': num(r[16]),
        'Max Speed': num(r[17]),
        Duration: str(r[18]),
        'Approx Toll Cost': num(r[19]),
        'Start Odometer': startOdo,
        'End Odometer': endOdo,
        'End Location': str(r[22]),
        'End Location URL': linkAt(ws, i, 22),
      });
    }
    days.sort((a, b) => a.Date.localeCompare(b.Date));
    detailByVehicle.set(vehicle, days);
  }

  const reports = [];
  for (const [i, r] of summary.entries()) {
    if (i < 6) continue;
    const vehicle = str(r[5]);
    if (!vehicle) continue;
    const allDays = detailByVehicle.get(vehicle);
    if (!allDays || !allDays.length) throw new Error(`No daily rows for ${vehicle} in ${name}`);

    const days = allDays.filter((d) => d.Date.startsWith(month));
    const dropped = allDays.filter((d) => !d.Date.startsWith(month));
    const minus = (value, key) =>
      fromSec(toSec(value) - dropped.reduce((s, d) => s + toSec(d[key]), 0));

    const distance = round2(num(r[14]) - dropped.reduce((s, d) => s + d.Distance, 0));
    const running = minus(r[16], 'Running');
    const idle = minus(r[17], 'Idle');
    const stop = minus(r[18], 'Stop');
    const inactive = minus(r[19], 'Inactive');
    const total = minus(r[20], 'Duration');

    let runningVsStop = str(r[15]);
    let workingDays = num(r[21]);
    let avgSpeed = num(r[24]);
    let maxSpeed = num(r[25]);
    let endOdo = num(r[26]);
    let endLocation = str(r[27]);
    let endLocationUrl = linkAt(summarySheet, i, 27);

    if (dropped.length) {
      const runSec = toSec(running);
      const stopSec = toSec(stop);
      const pct = runSec + stopSec ? Math.round((runSec / (runSec + stopSec)) * 100) : 0;
      runningVsStop = `${pct.toFixed(2)}% - ${(100 - pct).toFixed(2)}%`;
      workingDays -= dropped.filter(isWorkingDay).length;
      avgSpeed = runSec ? Math.round(distance / (runSec / 3600)) : 0;
      maxSpeed = Math.max(...days.map((d) => d['Max Speed']));
      const last = days[days.length - 1];
      endOdo = last['End Odometer'];
      endLocation = last['End Location'];
      endLocationUrl = last['End Location URL'];
    }

    reports.push({
      Month: month,
      Shift: shift,
      'Time Frame': timeFrame,
      Company: str(r[3]),
      Branch: str(r[4]),
      Vehicle: vehicle,
      'Vehicle Brand': str(r[6]),
      'Vehicle Model': str(r[7]),
      'Vehicle Type': str(r[8]),
      Driver: str(r[9]),
      'Employee No': str(r[10]),
      'IMEI No': str(r[11]),
      'Start Location': str(r[12]),
      'Start Location URL': linkAt(summarySheet, i, 12),
      'Start Odometer': num(r[13]),
      Distance: distance,
      'Running V/S Stop': runningVsStop,
      Running: running,
      Idle: idle,
      Stop: stop,
      Inactive: inactive,
      Duration: total,
      'Working Days': workingDays,
      'Max Stoppage': str(r[22]),
      'No of Idle': num(r[23]),
      'Avg Speed': avgSpeed,
      'Max Speed': maxSpeed,
      'End Odometer': endOdo,
      'End Location': endLocation,
      'End Location URL': endLocationUrl,
      'Over speed': num(kpis['Over speed']),
      Alerts: num(kpis['Alert(s)']),
      days,
    });
    if (dropped.length) {
      console.log(`  ${vehicle}: dropped ${dropped.map((d) => d.Date).join(', ')}`);
    }
  }

  console.log(`${name}: ${month} ${shift}, ${reports.length} vehicles, ${reports[0]?.days.length} days`);
  return reports;
}

function main() {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(dir)) {
    console.error('Usage: node scripts/buildGreenGlobeData.js <folder-with-xlsx>');
    process.exit(1);
  }
  const files = fs
    .readdirSync(dir)
    .filter((f) => /_(MOR|EVE)_.*\.xlsx$/i.test(f) && !f.startsWith('~$'));
  if (!files.length) {
    console.error(`No *_MOR_* or *_EVE_* .xlsx files in ${dir}`);
    process.exit(1);
  }

  // Merge into existing Green Globe data so later months can be added.
  const existing = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8')) : [];
  const byKey = new Map(existing.map((r) => [`${r.Month}|${r.Shift}|${r.Vehicle}`, r]));
  for (const f of files) {
    for (const r of parseWorkbook(path.join(dir, f))) {
      byKey.set(`${r.Month}|${r.Shift}|${r.Vehicle}`, r);
    }
  }
  const shiftOrder = { Morning: 0, Evening: 1 };
  const out = [...byKey.values()].sort(
    (a, b) =>
      a.Month.localeCompare(b.Month) ||
      shiftOrder[a.Shift] - shiftOrder[b.Shift] ||
      a.Vehicle.localeCompare(b.Vehicle)
  );
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2), 'utf8');
  console.log(`Saved ${out.length} reports to ${OUT_FILE}`);
}

main();
