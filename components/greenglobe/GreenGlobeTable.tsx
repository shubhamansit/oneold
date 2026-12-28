"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DETAIL_COLUMNS,
  detailValue,
  GREEN_GLOBE_COLORS,
  locationUrl,
  SUMMARY_COLUMNS,
  type GreenGlobeSummary,
} from "@/lib/greenGlobeData";

function Cell({ field, value, href }: { field: string; value: string; href?: string }) {
  const color = GREEN_GLOBE_COLORS[field];
  const style = color ? { color } : undefined;
  if (/Location/.test(field)) {
    return (
      <TableCell title={value} style={style}>
        <div className="line-clamp-2 w-[260px]">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {value}
            </a>
          ) : (
            value
          )}
        </div>
      </TableCell>
    );
  }
  return (
    <TableCell className="whitespace-nowrap" style={style}>
      {value}
    </TableCell>
  );
}

export default function GreenGlobeTable({ data }: { data: GreenGlobeSummary[] }) {
  const [expanded, setExpanded] = useState<string[]>([]);

  const toggle = (key: string) =>
    setExpanded((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );

  return (
    <div className="w-full">
      <Table>
        <TableHeader>
          <TableRow>
            {SUMMARY_COLUMNS.map((col) => (
              <TableHead key={col.key} className="whitespace-nowrap">
                {col.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={SUMMARY_COLUMNS.length}
                className="py-8 text-muted-foreground"
              >
                No matching records
              </TableCell>
            </TableRow>
          )}
          {data.map((row) => {
            const isOpen = expanded.includes(row.key);
            return (
              <React.Fragment key={row.key}>
                <TableRow>
                  {SUMMARY_COLUMNS.map((col) =>
                    col.key === "Vehicle" ? (
                      <TableCell key={col.key} className="whitespace-nowrap">
                        <button
                          type="button"
                          className="flex items-center gap-1 underline"
                          aria-expanded={isOpen}
                          onClick={() => toggle(row.key)}
                        >
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                          {row.Vehicle}
                        </button>
                      </TableCell>
                    ) : (
                      <Cell
                        key={col.key}
                        field={col.key}
                        value={String(row[col.key])}
                        href={locationUrl(row, col.key)}
                      />
                    )
                  )}
                </TableRow>
                {isOpen && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={SUMMARY_COLUMNS.length}>
                      <div className="sticky left-2 w-[calc(100vw-10rem)] rounded-md bg-muted p-4">
                        <div className="mb-2">
                          <h3 className="text-lg font-semibold">
                            More Details - {row.Vehicle} ({row.Shift})
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Working Days:{" "}
                            <span className="font-semibold text-foreground">
                              {row["Working Days"]}
                            </span>
                          </p>
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              {DETAIL_COLUMNS.map((col) => (
                                <TableHead key={col.key} className="whitespace-nowrap">
                                  {col.label}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {row.days.map((day) => (
                              <TableRow key={day.Date}>
                                {DETAIL_COLUMNS.map((col) => (
                                  <Cell
                                    key={col.key}
                                    field={col.key}
                                    value={String(detailValue(day, col.key))}
                                    href={locationUrl(day, col.key)}
                                  />
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
