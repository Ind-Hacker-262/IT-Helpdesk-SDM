import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GlassSurface } from "@/components/glass/glass-surface";

export interface TableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  getRowKey: (row: T) => string;
  renderMobileCard: (row: T) => ReactNode;
  emptyState: ReactNode;
  caption: string;
}

/**
 * Renders a readable solid-surface table on medium+ screens and stacked cards on small viewports
 * so mobile widths (320px-430px) never suffer horizontal page overflow or clipped cells.
 */
export function ResponsiveTable<T>({
  data,
  columns,
  getRowKey,
  renderMobileCard,
  emptyState,
  caption,
}: ResponsiveTableProps<T>) {
  if (data.length === 0) {
    return <>{emptyState}</>;
  }

  return (
    <div>
      {/* Mobile stacked card layout */}
      <div className="space-y-3 md:hidden">
        {data.map((row) => (
          <GlassSurface
            key={getRowKey(row)}
            variant="solid"
            className="glass-interactive p-4"
          >
            {renderMobileCard(row)}
          </GlassSurface>
        ))}
      </div>

      {/* Tablet / desktop table */}
      <GlassSurface variant="solid" className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {columns.map((col) => (
                  <th key={col.key} scope="col" className={cn("px-4 py-3", col.className)}>
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {data.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className="transition-colors hover:bg-[var(--glass-bg-subtle)]"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn("px-4 py-3.5 align-middle text-[var(--text-primary)]", col.className)}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassSurface>
    </div>
  );
}
