import { useState } from "react";
import { Button } from "@/components/ui";
import { download } from "./kit";

export type Row = Record<string, string | number | boolean | string[] | null | undefined>;

const text = (v: Row[string]) => (Array.isArray(v) ? v.join("; ") : v == null ? "" : String(v));
const cell = (v: Row[string]) => {
  let s = text(v);
  // a cell that starts like a formula must not run when opened in Excel
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const toCsv = (rows: Row[]) => {
  const cols = Object.keys(rows[0] ?? {});
  return [cols.map(cell).join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join(
    "\r\n",
  );
};

export const toMarkdown = (rows: Row[]) => {
  const cols = Object.keys(rows[0] ?? {});
  const line = (cells: string[]) =>
    `| ${cells.map((c) => c.replace(/\|/g, "\\|").replace(/\n/g, " ")).join(" | ")} |`;
  return [
    line(cols),
    line(cols.map(() => "---")),
    ...rows.map((r) => line(cols.map((c) => text(r[c])))),
  ].join("\n");
};

/** "Extract" button (EngiMate 3.0): Excel/CSV, JSON, Markdown, copy, or print. */
export function Extract({ rows, name }: { rows: Row[]; name: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const done = (m: string) => {
    setNote(m);
    setOpen(false);
  };
  const disabled = rows.length === 0;
  const item = "block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm hover:bg-soft";
  return (
    <div className="relative print:hidden">
      <Button
        variant="outline"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ⇩ Extract
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-48 rounded-2xl border border-line bg-card p-1 shadow-lg"
        >
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              download(`${name}.csv`, "﻿" + toCsv(rows), "text/csv");
              done("Saved as Excel (CSV).");
            }}
          >
            Excel / CSV
          </button>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              download(`${name}.json`, JSON.stringify(rows, null, 2), "application/json");
              done("Saved as JSON.");
            }}
          >
            JSON
          </button>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              download(`${name}.md`, toMarkdown(rows), "text/markdown");
              done("Saved as Markdown.");
            }}
          >
            Markdown
          </button>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              void navigator.clipboard?.writeText(toMarkdown(rows)).then(
                () => done("Copied."),
                () => done("Could not copy."),
              );
            }}
          >
            Copy
          </button>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              window.print();
            }}
          >
            Print / PDF
          </button>
        </div>
      )}
      <span role="status" className="sr-only">
        {note}
      </span>
    </div>
  );
}
