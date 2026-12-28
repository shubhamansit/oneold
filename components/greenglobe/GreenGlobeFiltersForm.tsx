"use client";

import { useEffect, useState } from "react";
import SelectBox from "react-select";
import { Download, X } from "lucide-react";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import "react-day-picker/dist/style.css";

type Option = { value: string; label: string };

export type GreenGlobeFilterState = {
  shift: string;
  month: string;
  vehicles: string[];
  dateRange?: DateRange;
};

export const EMPTY_GREEN_GLOBE_FILTERS: GreenGlobeFilterState = {
  shift: "All",
  month: "All",
  vehicles: [],
  dateRange: undefined,
};

type Props = {
  open: boolean;
  company: string;
  branch: string;
  monthOptions: Option[];
  vehicleNames: string[];
  applied: GreenGlobeFilterState;
  defaultMonth: Date;
  onApply: (filters: GreenGlobeFilterState) => void;
  onExport: (filters: GreenGlobeFilterState, mode: "summary" | "details") => Promise<void>;
  onClose: () => void;
};

const ALL: Option = { value: "All", label: "All" };
const SHIFT_OPTIONS: Option[] = [
  ALL,
  { value: "Morning", label: "Morning" },
  { value: "Evening", label: "Evening" },
];

export default function GreenGlobeFiltersForm({
  open,
  company,
  branch,
  monthOptions,
  vehicleNames,
  applied,
  defaultMonth,
  onApply,
  onExport,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<GreenGlobeFilterState>(applied);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (open) setDraft(applied);
  }, [open, applied]);

  const months = [ALL, ...monthOptions];
  const companyOption = { value: company, label: company };
  const branchOption = { value: branch, label: branch };

  const toggleVehicle = (name: string, checked: boolean) =>
    setDraft((prev) => ({
      ...prev,
      vehicles: checked
        ? [...prev.vehicles, name]
        : prev.vehicles.filter((v) => v !== name),
    }));

  const handleExport = async (mode: "summary" | "details") => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      onApply(draft);
      await onExport(draft, mode);
    } finally {
      setIsExporting(false);
    }
  };

  const calendarMonth =
    draft.dateRange?.from ??
    (draft.month !== "All"
      ? new Date(Number(draft.month.slice(0, 4)), Number(draft.month.slice(5, 7)) - 1, 1)
      : defaultMonth);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between border-b p-4">
        <h2 className="text-lg font-semibold">Filters</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
          <span className="sr-only">Close filters</span>
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:flex-row">
        <div className="flex w-full flex-col gap-3 sm:w-72">
          <Label htmlFor="gg-company-input">Company</Label>
          <SelectBox instanceId="gg-company" inputId="gg-company-input" options={[companyOption]} value={companyOption} />
          <Label htmlFor="gg-branch-input">Branch</Label>
          <SelectBox instanceId="gg-branch" inputId="gg-branch-input" options={[branchOption]} value={branchOption} />
          <Label htmlFor="gg-shift-input">Shift</Label>
          <SelectBox
            instanceId="gg-shift" inputId="gg-shift-input"
            options={SHIFT_OPTIONS}
            value={SHIFT_OPTIONS.find((o) => o.value === draft.shift) ?? ALL}
            onChange={(opt) => opt && setDraft((p) => ({ ...p, shift: opt.value }))}
          />
          <Label htmlFor="gg-month-input">Month</Label>
          <SelectBox
            instanceId="gg-month" inputId="gg-month-input"
            options={months}
            value={months.find((o) => o.value === draft.month) ?? ALL}
            onChange={(opt) =>
              opt && setDraft((p) => ({ ...p, month: opt.value, dateRange: undefined }))
            }
          />
          <Label>Vehicle</Label>
          <div className="max-h-64 overflow-y-auto rounded-md border p-2">
            {vehicleNames.map((name) => (
              <label key={name} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={draft.vehicles.includes(name)}
                  onChange={(e) => toggleVehicle(name, e.target.checked)}
                />
                {name}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <Label>Date Range</Label>
          {draft.dateRange?.from && (
            <div className="text-xs text-gray-500">
              Selected: {draft.dateRange.from.toLocaleDateString("en-GB")} -{" "}
              {(draft.dateRange.to ?? draft.dateRange.from).toLocaleDateString("en-GB")}
            </div>
          )}
          <Calendar
            key={`gg-cal-${open}-${draft.month}`}
            mode="range"
            selected={draft.dateRange}
            onSelect={(dateRange) => setDraft((p) => ({ ...p, dateRange }))}
            defaultMonth={calendarMonth}
            className="rounded-md border"
            numberOfMonths={1}
          />

          <div className="mt-auto space-y-2 pt-4">
            <div className="flex gap-2">
              <Button
                className="w-full bg-[#DB4848]"
                onClick={() => {
                  onApply(draft);
                  onClose();
                }}
              >
                Apply
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setDraft(EMPTY_GREEN_GLOBE_FILTERS);
                  onApply(EMPTY_GREEN_GLOBE_FILTERS);
                  onClose();
                }}
              >
                Reset
              </Button>
            </div>
            <Button
              variant="outline"
              className="w-full gap-2"
              disabled={isExporting}
              onClick={() => handleExport("summary")}
            >
              <Download className="h-4 w-4" />
              Export Summary XLSX
            </Button>
            <Button
              variant="outline"
              className="w-full gap-2"
              disabled={isExporting}
              onClick={() => handleExport("details")}
            >
              <Download className="h-4 w-4" />
              Export Details XLSX
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
