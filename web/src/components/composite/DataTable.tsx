import type { ReactNode } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/composite/skeletons'

export interface DataTableColumn<T> {
  header: string
  accessor: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  data: T[]
  keyExtractor: (row: T) => string
  emptyState?: ReactNode
  onRowClick?: (row: T) => void
  /** Visually-hidden table caption — screen readers announce it before the first cell. */
  caption?: string
  /** While true, renders skeleton rows matching `columns` instead of `data`. */
  loading?: boolean
}

// Presentational only, no entrance motion — this is dashboard staff tooling,
// used repeatedly by the same small team every day. Per the motion spec,
// tables here should be instant; row hover/click stays a plain CSS
// transition (functional, not a "signature moment").
export function DataTable<T>({ columns, data, keyExtractor, emptyState, onRowClick, caption, loading }: DataTableProps<T>) {
  if (loading) {
    return <TableSkeleton columns={columns.length} caption={caption} />
  }

  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>
  }

  return (
    <div className="max-h-[70vh] overflow-auto rounded-lg border border-border bg-card">
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <TableHeader className="sticky top-0 z-10 bg-card">
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.header} scope="col" className={col.className}>
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow
              key={keyExtractor(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={
                onRowClick
                  ? (event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onRowClick(row)
                      }
                    }
                  : undefined
              }
              tabIndex={onRowClick ? 0 : undefined}
              className={`odd:bg-transparent even:bg-muted/30 transition-colors outline-none hover:bg-primary/5 ${onRowClick ? 'cursor-pointer focus-visible:ring-3 focus-visible:-outline-offset-2 focus-visible:ring-ring/50' : ''}`}
            >
              {columns.map((col) => (
                <TableCell key={col.header} className={col.className}>
                  {col.accessor(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
