// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Rating } from "./badges";
import { DataTable, type Column } from "./data-table";

type Row = { name: string; share: number };
const rows: Row[] = [
  { name: "praise", share: 59 },
  { name: "bug_crash", share: 6 },
];
const columns: Column<Row>[] = [
  { header: "Category", rowHeader: true, cell: (row) => row.name },
  {
    header: "Share",
    headerNote: "this week",
    align: "right",
    cell: (row) => `${row.share}%`,
  },
  { header: "Open", headerHidden: true, tableOnly: true, cell: () => "›" },
];

describe("DataTable", () => {
  it("renders a captioned table with row headers", () => {
    render(
      <DataTable
        caption="By category"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.name}
      />,
    );
    const table = screen.getByRole("table", { name: "By category" });
    expect(
      within(table).getByRole("rowheader", { name: "bug_crash" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Share this week" }),
    ).toBeInTheDocument();
    // A hidden header still names the column for screen readers.
    expect(
      within(table).getByRole("columnheader", { name: "Open" }),
    ).toBeInTheDocument();
  });

  it("gives phones a list: the row header as title, then label and value", () => {
    const { container } = render(
      <DataTable
        caption="By category"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.name}
      />,
    );
    const items = container.querySelectorAll("ul > li");
    expect(items).toHaveLength(2);
    const first = items[0] as HTMLElement;
    expect(within(first).getByText("praise")).toBeInTheDocument();
    expect(within(first).getByRole("term")).toHaveTextContent(
      "Share · this week",
    );
    expect(within(first).getByRole("definition")).toHaveTextContent("59%");
    // Table-only columns (chevrons) are left out of the list.
    expect(within(first).queryByText("›")).not.toBeInTheDocument();
  });

  it("uses a custom phone row when given one", () => {
    const { container } = render(
      <DataTable
        caption="By category"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.name}
        mobileRow={(r) => <span>card {r.name}</span>}
      />,
    );
    expect(container.querySelector("ul > li")).toHaveTextContent("card praise");
  });
});

describe("Rating", () => {
  it("keeps two decimals for averages and none for star ratings", () => {
    render(
      <>
        <Rating value={3.6} />
        <Rating value={1} />
      </>,
    );
    expect(screen.getByText("Rated 3.60 of 5")).toBeInTheDocument();
    expect(screen.getByText("Rated 1 of 5")).toBeInTheDocument();
  });
});
