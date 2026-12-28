"use client";

import { useEffect, useMemo, useState } from "react";
import Cookies from "js-cookie";
import jwt from "jsonwebtoken";
import { useRouter } from "next/navigation";
import { Filter, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import GreenGlobeFiltersForm, {
  EMPTY_GREEN_GLOBE_FILTERS,
  type GreenGlobeFilterState,
} from "@/components/greenglobe/GreenGlobeFiltersForm";
import GreenGlobeTable from "@/components/greenglobe/GreenGlobeTable";
import { isGreenGlobeUser } from "@/lib/authUsers";
import {
  buildGreenGlobeSummaries,
  buildGreenGlobeTotals,
  formatGreenGlobeDate,
  formatGreenGlobeMonth,
  GREEN_GLOBE_COLORS,
  toIsoDate,
  type GreenGlobeReport,
} from "@/lib/greenGlobeData";
import { exportGreenGlobeXlsx } from "@/lib/exportGreenGlobeXlsx";
import greenGlobeData from "@/data/greenglobe/travelSummary.json";

const ALL_DATA = greenGlobeData as GreenGlobeReport[];

const MONTH_OPTIONS = [...new Set(ALL_DATA.map((r) => r.Month))]
  .sort()
  .map((m) => ({ value: m, label: formatGreenGlobeMonth(m) }));
const VEHICLE_NAMES = [...new Set(ALL_DATA.map((r) => r.Vehicle))].sort();
const COMPANY_INFO = [
  { label: "Company", value: [...new Set(ALL_DATA.map((r) => r.Company))].join(", ") },
  { label: "Branch", value: [...new Set(ALL_DATA.map((r) => r.Branch))].join(", ") },
];
const FIRST_MONTH = MONTH_OPTIONS[0]?.value ?? "2026-06";
const DEFAULT_MONTH = new Date(
  Number(FIRST_MONTH.slice(0, 4)),
  Number(FIRST_MONTH.slice(5, 7)) - 1,
  1
);

function summariesFor(filters: GreenGlobeFilterState, search: string) {
  const from = filters.dateRange?.from;
  const to = filters.dateRange?.to ?? from;
  return buildGreenGlobeSummaries(ALL_DATA, {
    shift: filters.shift,
    month: filters.month,
    vehicles: filters.vehicles,
    from: from ? toIsoDate(from) : undefined,
    to: to ? toIsoDate(to) : undefined,
    search,
  });
}

export default function GreenGlobeTravelSummaryPage() {
  const router = useRouter();
  const [isAllowed, setIsAllowed] = useState(false);
  const [search, setSearch] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<GreenGlobeFilterState>(EMPTY_GREEN_GLOBE_FILTERS);

  useEffect(() => {
    const token = Cookies.get("isAuthenticated");
    if (!token) {
      router.replace("/");
      return;
    }
    try {
      const decoded = jwt.verify(token, "SUPERSECRET") as { email?: string };
      if (!isGreenGlobeUser(decoded.email)) {
        router.replace("/");
        return;
      }
      setIsAllowed(true);
    } catch {
      router.replace("/");
    }
  }, [router]);

  const rows = useMemo(() => summariesFor(filters, search), [filters, search]);
  const totals = useMemo(() => buildGreenGlobeTotals(rows), [rows]);

  const rangeLabel = useMemo(() => {
    const dates = rows.flatMap((r) => r.days.map((d) => d.Date)).sort();
    if (!dates.length) return "";
    return `${formatGreenGlobeDate(dates[0])} to ${formatGreenGlobeDate(dates[dates.length - 1])}`;
  }, [rows]);

  const activeFilterCount = [
    filters.shift !== "All",
    filters.month !== "All",
    filters.vehicles.length > 0,
    Boolean(filters.dateRange?.from),
  ].filter(Boolean).length;

  if (!isAllowed) return null;

  return (
    <div className="relative min-h-screen w-full">
      <header className="sticky top-0 z-10 border-b bg-white">
        <div className="w-full px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Travel Summary</h1>
              <p className="text-sm text-muted-foreground">
                Green Globe Waste Pvt Ltd - Vadodara
                {rangeLabel ? ` · ${rangeLabel}` : ""}
                {filters.shift !== "All" ? ` · ${filters.shift} shift` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search Vehicle"
                  className="w-48 rounded border px-2 py-1 pr-8"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Search className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => setIsFilterOpen(true)}
              >
                <Filter className="h-4 w-4" />
                <span className="sr-only">
                  {activeFilterCount
                    ? `Toggle filters (${activeFilterCount} applied)`
                    : "Toggle filters"}
                </span>
                {activeFilterCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DB4848] px-1 text-[10px] font-semibold leading-none text-white"
                  >
                    {activeFilterCount}
                  </span>
                )}
              </Button>
              <Button
                onClick={() => {
                  Cookies.remove("isAuthenticated");
                  router.push("/");
                }}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="w-full px-4 py-4">
        <dl className="mb-3 flex flex-wrap items-center gap-x-8 gap-y-1 text-sm">
          {COMPANY_INFO.map((info) => (
            <div key={info.label} className="flex flex-wrap items-baseline gap-x-2">
              <dt className="text-muted-foreground">{info.label}:</dt>
              <dd className="font-semibold">{info.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {totals.map((t) => (
            <div key={t.label} className="rounded-md border bg-white px-3 py-2">
              <div className="text-xs text-muted-foreground">{t.label}</div>
              <div
                className="text-sm font-semibold"
                style={{ color: GREEN_GLOBE_COLORS[t.label] }}
              >
                {t.value}
              </div>
            </div>
          ))}
        </div>
        <GreenGlobeTable data={rows} />
      </main>

      <div
        className={`fixed right-0 top-0 z-40 h-full w-[min(100vw,42rem)] bg-white shadow-lg transition-transform duration-300 ease-in-out ${
          isFilterOpen ? "translate-x-0" : "pointer-events-none invisible translate-x-full"
        }`}
        aria-hidden={!isFilterOpen}
      >
        <GreenGlobeFiltersForm
          open={isFilterOpen}
          company={ALL_DATA[0]?.Company ?? ""}
          branch={ALL_DATA[0]?.Branch ?? ""}
          monthOptions={MONTH_OPTIONS}
          vehicleNames={VEHICLE_NAMES}
          applied={filters}
          defaultMonth={DEFAULT_MONTH}
          onApply={setFilters}
          onExport={async (next, mode) => {
            const exportRows = summariesFor(next, search);
            if (!exportRows.length) {
              toast.error("No records to export");
              return;
            }
            await exportGreenGlobeXlsx(exportRows, mode);
          }}
          onClose={() => setIsFilterOpen(false)}
        />
      </div>
      {isFilterOpen && (
        <button
          type="button"
          aria-label="Close filters overlay"
          className="fixed inset-0 z-30 bg-black/20"
          onClick={() => setIsFilterOpen(false)}
        />
      )}
    </div>
  );
}
