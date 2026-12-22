// No "use client": works in server components and inside client ones
// (the chart table views).

import type { ReactNode } from "react";

import { ScrollArea } from "./scroll-area";

export type Column<T> = {
  header: string;
  /** A second, smaller line under the header, e.g. "61 reviews". */
  headerNote?: string;
  /** Header only for screen readers (e.g. a column of chevrons). */
  headerHidden?: boolean;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  /** The column that names the row (a <th scope="row">, and each card's title). */
  rowHeader?: boolean;
  /** Only in the wide table, e.g. a decorative chevron. */
  tableOnly?: boolean;
  className?: string;
};

/**
 * A real <table> from the md breakpoint up; below it, each row becomes a
 * stacked block: the row header as a title, then "label  value" pairs.
 * Screen readers get a table on wide screens and a list of
 * description lists on phones; both carry every value.
 */
export function DataTable<T>({
  caption,
  captionVisible = false,
  columns,
  rows,
  rowKey,
  dense = false,
  mobileRow,
}: {
  caption: string;
  captionVisible?: boolean;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Tighter cells, for narrow cards. */
  dense?: boolean;
  /** Custom phone layout for a row; the default is a title plus label/value pairs. */
  mobileRow?: (row: T) => ReactNode;
}) {
  const header = columns.find((column) => column.rowHeader);
  const details = columns.filter(
    (column) => !column.rowHeader && !column.tableOnly,
  );
  const pad = dense ? "px-3" : "px-4 first:pl-6 last:pr-6";
  const alignClass = (column: Column<T>) =>
    column.align === "right" ? "text-right" : "text-left";

  return (
    <>
      <ScrollArea label={caption} className="max-md:hidden">
        <table className="w-full text-left text-body">
          <caption
            className={
              captionVisible ? "pb-2 text-left text-ui text-muted" : "sr-only"
            }
          >
            {caption}
          </caption>
          <thead className="bg-panel text-ui text-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className={`${pad} py-3 font-medium ${alignClass(column)}`}
                >
                  {column.headerHidden ? (
                    <span className="sr-only">{column.header}</span>
                  ) : (
                    column.header
                  )}
                  {column.headerNote && " "}
                  {column.headerNote && (
                    <span className="block text-caption font-normal">
                      {column.headerNote}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-t border-line">
                {columns.map((column) =>
                  column.rowHeader ? (
                    <th
                      key={column.header}
                      scope="row"
                      className={`${pad} py-3 font-normal ${alignClass(column)} ${column.className ?? ""}`}
                    >
                      {column.cell(row)}
                    </th>
                  ) : (
                    <td
                      key={column.header}
                      className={`${pad} py-3 tabular-nums ${alignClass(column)} ${column.className ?? ""}`}
                    >
                      {column.cell(row)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>

      <div className="md:hidden">
        <p
          className={
            captionVisible ? "px-4 pb-2 text-ui text-muted" : "sr-only"
          }
        >
          {caption}
        </p>
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={rowKey(row)} className="px-4 py-4">
              {mobileRow ? (
                mobileRow(row)
              ) : (
                <>
                  {header && (
                    <div
                      className={`text-body font-semibold text-text ${header.className ?? ""}`}
                    >
                      {header.cell(row)}
                    </div>
                  )}
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-ui">
                    {details.map((column) => (
                      <div key={column.header} className="contents">
                        <dt className="text-muted">
                          {column.header}
                          {column.headerNote && (
                            <span className="text-caption">
                              {" "}
                              · {column.headerNote}
                            </span>
                          )}
                        </dt>
                        <dd className="text-right text-text tabular-nums">
                          {column.cell(row)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
