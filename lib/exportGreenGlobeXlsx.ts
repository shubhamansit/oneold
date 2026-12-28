import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import {
  buildGreenGlobeTotals,
  DETAIL_COLUMNS,
  detailValue,
  formatGreenGlobeDate,
  GREEN_GLOBE_COLORS,
  locationUrl,
  SUMMARY_COLUMNS,
  type GreenGlobeSummary,
} from "@/lib/greenGlobeData";

type ExportCell = { value: string | number; field: string; href?: string };

function argb(field: string) {
  const color = GREEN_GLOBE_COLORS[field];
  return color ? `FF${color.slice(1)}` : undefined;
}

function durationLabel(rows: GreenGlobeSummary[]) {
  const dates = rows.flatMap((r) => r.days.map((d) => d.Date)).sort();
  if (!dates.length) return "Duration: --";
  return `Duration: from ${formatGreenGlobeDate(dates[0])} to ${formatGreenGlobeDate(dates[dates.length - 1])}`;
}

function writeSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  title: string,
  subtitle: string,
  headers: string[],
  body: ExportCell[][],
  totals?: { label: string; value: string }[]
) {
  const sheet = workbook.addWorksheet(name);
  sheet.getCell("A1").value = title;
  sheet.getCell("A1").font = { bold: true, size: 14 };
  sheet.getCell("A2").value = subtitle;

  let headerIndex = 4;
  if (totals) {
    totals.forEach((t, i) => {
      const row = sheet.getRow(4 + i);
      row.getCell(1).value = t.label;
      row.getCell(1).font = { bold: true };
      row.getCell(2).value = t.value;
      const color = argb(t.label);
      if (color) row.getCell(2).font = { color: { argb: color } };
    });
    headerIndex = 5 + totals.length;
  }

  const header = sheet.getRow(headerIndex);
  headers.forEach((h, i) => {
    const cell = header.getCell(i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDB4848" } };
    sheet.getColumn(i + 1).width = /Location/.test(h)
      ? 50
      : /Vehicle$|Company|Branch/.test(h)
        ? 34
        : Math.max(14, h.length + 2);
  });
  body.forEach((values, r) => {
    const row = sheet.getRow(headerIndex + 1 + r);
    values.forEach((v, c) => {
      const cell = row.getCell(c + 1);
      cell.value = v.href ? { text: String(v.value), hyperlink: v.href } : v.value;
      const color = argb(v.field);
      if (color) cell.font = { color: { argb: color } };
    });
  });
}

export async function exportGreenGlobeXlsx(
  rows: GreenGlobeSummary[],
  mode: "summary" | "details"
) {
  const workbook = new ExcelJS.Workbook();
  const subtitle = durationLabel(rows);

  if (mode === "summary") {
    writeSheet(
      workbook,
      "Travel Summary",
      "Travel Summary",
      subtitle,
      SUMMARY_COLUMNS.map((c) => c.label),
      rows.map((r) =>
        SUMMARY_COLUMNS.map((c) => ({
          value: r[c.key] as string | number,
          field: c.key,
          href: locationUrl(r, c.key),
        }))
      ),
      [
        { label: "Company", value: [...new Set(rows.map((r) => r.Company))].join(", ") },
        { label: "Branch", value: [...new Set(rows.map((r) => r.Branch))].join(", ") },
        ...buildGreenGlobeTotals(rows),
      ]
    );
  } else {
    rows.forEach((r, i) => {
      const id = r.Vehicle.split(" ")[0];
      writeSheet(
        workbook,
        `${i + 1}. ${id.slice(-5)} ${r.Shift}`.slice(0, 31),
        `${r.Vehicle} (${r.Shift})`,
        durationLabel([r]),
        ["Vehicle", "Shift", ...DETAIL_COLUMNS.map((c) => c.label)],
        r.days.map((d) => [
          { value: r.Vehicle, field: "Vehicle" },
          { value: r.Shift, field: "Shift" },
          ...DETAIL_COLUMNS.map((c) => ({
            value: detailValue(d, c.key),
            field: c.key,
            href: locationUrl(d, c.key),
          })),
        ]),
        [{ label: "Working Days", value: String(r["Working Days"]) }]
      );
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const name = mode === "summary" ? "Travel_Summary" : "Travel_Details";
  saveAs(blob, `${name}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
