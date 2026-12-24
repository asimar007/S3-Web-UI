import { useEffect, useRef } from "react";
import { DropdownMenu } from "radix-ui";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  ListFilter,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { sortLabels, type Sort, type Filter } from "./listing";

export const menuClass = "panel z-40 min-w-40 p-1.5 text-sm";
export const optionClass =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 outline-none data-[highlighted]:bg-muted";

interface ToolbarProps {
  query: string;
  filter: Filter;
  sort: Sort;
  grid: boolean;
  onQuery: (value: string) => void;
  onFilter: (filter: Filter) => void;
  onSort: (by: Sort["by"]) => void;
  onGrid: (grid: boolean) => void;
}

const filters: Filter[] = ["All items", "Folders", "Files"];
const sortKeys = Object.keys(sortLabels) as Sort["by"][];

export function Toolbar({
  query,
  filter,
  sort,
  grid,
  onQuery,
  onFilter,
  onSort,
  onGrid,
}: ToolbarProps) {
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        document.querySelector('[role="dialog"],[role="menu"]') ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input,textarea,[contenteditable]"))
      )
        return;
      event.preventDefault();
      search.current?.focus();
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4">
      <div className="flex h-9 min-w-0 basis-full items-center gap-2 rounded-md border border-input bg-card px-3 text-muted-foreground focus-within:border-foreground focus-within:ring-2 focus-within:ring-foreground/5 sm:max-w-[340px] sm:flex-1">
        <Search size={16} className="shrink-0" />
        <input
          ref={search}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              onQuery("");
              search.current?.blur();
            }
          }}
          placeholder="Search visible items"
          aria-label="Search visible files and folders"
          className="min-w-0 flex-1 text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
        />
        {query ? (
          <button
            className="p-1"
            aria-label="Clear search"
            onClick={() => {
              onQuery("");
              search.current?.focus();
            }}
          >
            <X size={14} />
          </button>
        ) : (
          <kbd className="hidden rounded-sm border bg-background px-1.5 font-mono text-xs sm:inline">
            /
          </kbd>
        )}
      </div>
      <div className="flex items-center gap-2 sm:ml-auto">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 px-2.5">
              <ListFilter size={16} />
              {filter}
              <ChevronDown size={13} className="text-muted-foreground" />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className={menuClass}
            >
              {filters.map((value) => (
                <DropdownMenu.Item
                  key={value}
                  className={optionClass}
                  onSelect={() => onFilter(value)}
                >
                  {value}
                  {filter === value && <Check size={14} className="ml-auto" />}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              variant="outline"
              size="icon"
              className={cn("size-9", !grid && "sm:hidden")}
              title="Sort items"
              aria-label="Sort items"
            >
              <ArrowUpDown size={15} />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className={menuClass}
            >
              {sortKeys.map((key) => (
                <DropdownMenu.Item
                  key={key}
                  className={optionClass}
                  onSelect={() => onSort(key)}
                >
                  {sortLabels[key]}
                  {sort.by === key && <Direction sort={sort} />}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      <div
        role="group"
        aria-label="View"
        className="flex h-9 items-center rounded-md border p-0.5"
      >
        {[List, LayoutGrid].map((Icon, index) => {
          const active = grid === Boolean(index);
          const label = index ? "Grid view" : "List view";
          return (
            <button
              key={label}
              aria-label={label}
              title={label}
              aria-pressed={active}
              onClick={() => onGrid(Boolean(index))}
              className={cn(
                "grid h-full w-8 place-items-center rounded-sm",
                active
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon size={16} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Direction({ sort }: { sort: Sort }) {
  const Icon = sort.descending ? ArrowDown : ArrowUp;
  return (
    <Icon
      size={13}
      className="ml-1"
      aria-label={sort.descending ? "Descending" : "Ascending"}
    />
  );
}

export function ColumnHeaders({
  sort,
  onSort,
}: Pick<ToolbarProps, "sort" | "onSort">) {
  return (
    <div className="object-row stamp hidden border-y bg-background text-muted-foreground sm:grid">
      {sortKeys.map((key) => (
        <button
          key={key}
          className={cn(
            "flex w-fit items-center uppercase hover:text-foreground",
            sort.by === key && "text-foreground",
          )}
          onClick={() => onSort(key)}
        >
          {sortLabels[key]}
          {sort.by === key && <Direction sort={sort} />}
        </button>
      ))}
      <span className="text-right">Actions</span>
    </div>
  );
}
