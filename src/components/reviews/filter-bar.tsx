"use client";
// Client component: the review filters. Every change is written to the URL
// (/reviews?category=bug_crash&...), and the server page renders the
// results for that URL, so a search can be shared or bookmarked.
// Without JavaScript the desktop filters are still a plain GET form.

import { ChevronDown, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button-link";
import { useModalDialog } from "@/components/ui/use-modal-dialog";
import { formatCount } from "@/lib/format";
import {
  countFilters,
  reviewsHref,
  SORT_OPTIONS,
  toSearchParams,
  type ReviewFilters,
  type ReviewSort,
} from "@/lib/review-filters";
import type { Category } from "@/lib/schemas";

/** Wait this long after the last key press before searching. */
const SEARCH_DELAY_MS = 300;
const RATINGS = [1, 2, 3, 4, 5];

export type FilterOptions = {
  apps: { id: string; name: string }[];
  categories: Category[];
  weeks: { value: string; label: string }[];
};

/** Same filters, back to page 1 (a new search starts at the top). */
function withChange(
  filters: ReviewFilters,
  change: Partial<ReviewFilters>,
): ReviewFilters {
  return { ...filters, ...change, page: 1 };
}

const fieldLabel = "mb-1.5 block text-ui font-semibold text-text";
const control =
  "h-12 w-full rounded-input border border-line2 bg-card2 text-body text-text focus-within:border-accent focus-within:outline-1 focus-within:outline-accent";
const selectClass = `${control} appearance-none pr-10 pl-4`;

export function FilterBar({
  filters,
  options,
}: {
  filters: ReviewFilters;
  options: FilterOptions;
}) {
  const router = useRouter();
  const go = (next: ReviewFilters, replace = false) => {
    const href = reviewsHref(next);
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  };

  return (
    <>
      {/* Desktop: a filter card */}
      <form
        action="/reviews"
        method="get"
        role="search"
        aria-label="Filter reviews"
        onSubmit={(event) => event.preventDefault()}
        className="hidden grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] gap-3 rounded-card border border-line bg-card p-5 lg:grid"
      >
        <div>
          <label htmlFor="filter-q" className={fieldLabel}>
            Search text
          </label>
          <SearchInput
            id="filter-q"
            value={filters.q}
            onSearch={(q) => go(withChange(filters, { q }), true)}
          />
        </div>
        <SelectField
          id="filter-app"
          name="app"
          label="App"
          value={filters.app}
          onChange={(app) => go(withChange(filters, { app }))}
          options={[
            { value: "", label: "All apps" },
            ...options.apps.map((app) => ({ value: app.id, label: app.name })),
          ]}
        />
        <SelectField
          id="filter-category"
          name="category"
          label="Category"
          value={filters.category}
          onChange={(category) =>
            go(
              withChange(filters, {
                category: (category || undefined) as Category | undefined,
              }),
            )
          }
          options={[
            { value: "", label: "All categories" },
            ...options.categories.map((c) => ({ value: c, label: c })),
          ]}
        />
        <SelectField
          id="filter-rating"
          name="rating"
          label="Rating"
          value={filters.rating?.toString()}
          onChange={(rating) =>
            go(
              withChange(filters, {
                rating: rating ? Number(rating) : undefined,
              }),
            )
          }
          options={[
            { value: "", label: "Any" },
            ...RATINGS.map((r) => ({ value: String(r), label: `★ ${r}` })),
          ]}
        />
        <SelectField
          id="filter-week"
          name="week"
          label="Week"
          value={filters.week}
          onChange={(week) =>
            go(withChange(filters, { week: week || undefined }))
          }
          options={[{ value: "", label: "All weeks" }, ...options.weeks]}
        />
        {/* Lets the form work without JavaScript. Hidden until it gets focus. */}
        <button
          type="submit"
          className="sr-only focus:not-sr-only focus:rounded-pill focus:bg-accent focus:px-4 focus:py-2 focus:text-ui focus:font-semibold focus:text-accent-ink"
        >
          Apply filters
        </button>
      </form>

      {/* Phones: search, a Filters button that opens a sheet, and sort */}
      <div className="flex flex-col gap-3 lg:hidden">
        <form
          role="search"
          aria-label="Search reviews"
          onSubmit={(e) => e.preventDefault()}
        >
          <label htmlFor="filter-q-mobile" className="sr-only">
            Search review text
          </label>
          <SearchInput
            id="filter-q-mobile"
            value={filters.q}
            onSearch={(q) => go(withChange(filters, { q }), true)}
          />
        </form>
        <div className="flex gap-3">
          <FilterSheet
            filters={filters}
            options={options}
            onApply={(next) => go(next)}
          />
          <SortSelect
            id="sort-mobile"
            value={filters.sort}
            onChange={(sort) => go(withChange(filters, { sort }))}
            compact
          />
        </div>
      </div>
    </>
  );
}

/** Text search that updates the URL shortly after typing stops. */
function SearchInput({
  id,
  value = "",
  onSearch,
}: {
  id: string;
  value?: string;
  onSearch: (q: string | undefined) => void;
}) {
  const [text, setText] = useState(value);
  // Searches we sent whose results haven't arrived yet, oldest first.
  const [sent, setSent] = useState<string[]>([]);
  // When the URL changes from elsewhere (a removed chip, back button), show
  // its value. But when it changes because our own search arrived, leave the
  // field alone: on a slow connection the visitor has typed on since then.
  // Comparing with the previous value during render is React's recommended
  // way to do this.
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    const arrived = sent.lastIndexOf(value);
    setSent(arrived === -1 ? [] : sent.slice(arrived + 1));
    if (arrived === -1) setText(value);
  }

  function search(q: string) {
    if (q !== value) setSent((earlier) => [...earlier, q]);
    onSearch(q || undefined);
  }
  const searchRef = useRef(search);
  useEffect(() => {
    searchRef.current = search;
  });

  // Debounce: search once typing has paused, not on every key press.
  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(
      () => searchRef.current(text.trim()),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [text, value]);

  return (
    <div className={`${control} flex items-center gap-3 px-4`}>
      <Search
        aria-hidden="true"
        className="size-4 shrink-0 text-muted"
        strokeWidth={1.8}
      />
      <input
        id={id}
        name="q"
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // Enter searches right away.
          if (event.key === "Enter") search(text.trim());
        }}
        placeholder="Search review text"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setText("");
            search("");
          }}
          className="-mr-2 grid size-9 place-items-center rounded-pill text-muted hover:text-text"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}

function SelectField({
  id,
  name,
  label,
  value = "",
  options,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={selectClass}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
          strokeWidth={1.8}
        />
      </div>
    </div>
  );
}

/**
 * "Most severe first ▾". A native select, so it works with every input
 * method. `compact` (phones) shows just "Sort ▾" over an invisible select:
 * tapping opens the phone's own picker.
 */
export function SortSelect({
  id,
  value,
  onChange,
  compact = false,
}: {
  id: string;
  value: ReviewSort;
  onChange: (sort: ReviewSort) => void;
  compact?: boolean;
}) {
  const box =
    "h-11 rounded-pill border border-line2 bg-card2 pr-10 pl-4 text-body font-semibold text-text";
  return (
    // The select is invisible on phones, so the wrapper shows its focus ring.
    // overflow-hidden: in Safari the long option text would widen the page.
    <div className="relative overflow-hidden rounded-pill has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-accent">
      <label htmlFor={id} className="sr-only">
        Sort
      </label>
      {compact && (
        <span aria-hidden="true" className={`${box} flex h-12 items-center`}>
          Sort
        </span>
      )}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as ReviewSort)}
        className={
          compact
            ? "absolute inset-0 w-full cursor-pointer appearance-none opacity-0"
            : `${box} appearance-none`
        }
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-text"
        strokeWidth={1.8}
      />
    </div>
  );
}

/** Desktop sort, next to the result count. */
export function ResultsSort({ filters }: { filters: ReviewFilters }) {
  const router = useRouter();
  return (
    <SortSelect
      id="sort"
      value={filters.sort}
      onChange={(sort) =>
        router.push(reviewsHref(withChange(filters, { sort })), {
          scroll: false,
        })
      }
    />
  );
}

// ---------------------------------------------------------------------------
// Phone filter sheet
// ---------------------------------------------------------------------------

const SHEET_ID = "filter-sheet";

/**
 * "Filters (2)" button and a bottom sheet (a modal dialog) with the filters
 * as chips. Choices are a draft until "Show N reviews"; the count is asked
 * from GET /api/reviews as the draft changes.
 */
function FilterSheet({
  filters,
  options,
  onApply,
}: {
  filters: ReviewFilters;
  options: FilterOptions;
  onApply: (filters: ReviewFilters) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const [count, setCount] = useState<number>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeAndRestoreFocus = useModalDialog({
    open,
    setOpen,
    dialogRef: sheetRef,
    initialFocusRef: closeRef,
    triggerRef,
  });
  const active = countFilters(filters, ["q"]);

  function openSheet() {
    setDraft(filters);
    setOpen(true);
  }

  // Ask the API how many reviews the draft matches (pageSize=1: only the count).
  const draftQuery = toSearchParams({
    ...draft,
    page: 1,
    pageSize: 1,
  }).toString();
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch(`/api/reviews?${draftQuery}`, { signal: controller.signal })
      .then((response) =>
        response.ok ? response.json() : Promise.reject(response),
      )
      .then((data: { total: number }) => setCount(data.total))
      .catch(() => {
        if (!controller.signal.aborted) setCount(undefined);
      });
    return () => controller.abort();
  }, [open, draftQuery]);

  const set = (change: Partial<ReviewFilters>) =>
    setDraft((d) => withChange(d, change));
  const chip = (selected: boolean) =>
    `inline-flex h-10 items-center gap-1.5 rounded-pill border px-4 text-ui ${
      selected
        ? "border-accent/60 bg-accent/20 font-semibold text-text"
        : "border-line2 text-text hover:bg-card2"
    }`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={SHEET_ID}
        aria-haspopup="dialog"
        onClick={openSheet}
        className={`${buttonClass("secondary")} h-12 flex-1`}
      >
        <SlidersHorizontal
          aria-hidden="true"
          className="size-4"
          strokeWidth={1.8}
        />
        Filters
        {/* The space keeps the name "Filters 2 active", not "Filters2 active". */}
        {active > 0 && " "}
        {active > 0 && (
          <span className="grid size-6 place-items-center rounded-pill bg-accent text-caption text-accent-ink">
            <span aria-hidden="true">{active}</span>
            <span className="sr-only">{active} active</span>
          </span>
        )}
      </button>

      <div hidden={!open} className="fixed inset-0 z-50 lg:hidden">
        {/* Dimmed page behind the sheet; tapping it closes the sheet. */}
        <div
          aria-hidden="true"
          onClick={closeAndRestoreFocus}
          className="absolute inset-0 bg-black/60"
        />
        <div
          ref={sheetRef}
          id={SHEET_ID}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${SHEET_ID}-title`}
          className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-tile border-t border-line2 bg-card px-5 pt-3 pb-6 motion-safe:animate-sheet-in"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1.5 w-12 rounded-pill bg-line2"
          />
          <div className="flex items-center justify-between">
            <h2
              id={`${SHEET_ID}-title`}
              className="text-section font-semibold text-text"
            >
              Filters
            </h2>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close filters"
              onClick={closeAndRestoreFocus}
              className="grid size-11 place-items-center rounded-pill border border-line2 bg-card2 text-text"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </button>
          </div>

          <fieldset className="mt-5">
            <legend className={fieldLabel}>App</legend>
            <div className="flex flex-wrap gap-2">
              {[{ id: undefined, name: "All" }, ...options.apps].map((app) => (
                <button
                  key={app.name}
                  type="button"
                  aria-pressed={draft.app === app.id}
                  onClick={() => set({ app: app.id })}
                  className={chip(draft.app === app.id)}
                >
                  {app.name}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className={fieldLabel}>Category</legend>
            <div className="flex flex-wrap gap-2">
              {options.categories.map((category) => {
                const selected = draft.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      set({ category: selected ? undefined : category })
                    }
                    className={`${chip(selected)} font-mono`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className={fieldLabel}>Rating</legend>
            <div className="flex flex-wrap gap-2">
              {RATINGS.map((rating) => {
                const selected = draft.rating === rating;
                return (
                  <button
                    key={rating}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${rating} star${rating === 1 ? "" : "s"}`}
                    onClick={() =>
                      set({ rating: selected ? undefined : rating })
                    }
                    className={chip(selected)}
                  >
                    <Star
                      aria-hidden="true"
                      className="size-3.5 text-medium-fg"
                      fill="currentColor"
                      strokeWidth={0}
                    />
                    {rating}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-5">
            <SelectField
              id="sheet-week"
              name="week"
              label="Week"
              value={draft.week}
              onChange={(week) => set({ week: week || undefined })}
              options={[{ value: "", label: "All weeks" }, ...options.weeks]}
            />
          </div>

          {/* Stays visible at the bottom while the sheet scrolls. */}
          <div className="sticky -bottom-6 mt-6 -mb-6 flex gap-3 border-t border-line bg-card py-4">
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  app: undefined,
                  category: undefined,
                  rating: undefined,
                  severity: undefined,
                  week: undefined,
                  page: 1,
                })
              }
              className={buttonClass("secondary")}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                closeAndRestoreFocus();
                onApply(draft);
              }}
              className={`${buttonClass("primary")} flex-1`}
            >
              {count === undefined
                ? "Show reviews"
                : `Show ${formatCount(count)} review${count === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
