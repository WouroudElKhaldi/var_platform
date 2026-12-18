import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'

// Shared skeleton shapes, each sized to match the real component it stands
// in for (ContentCard, StatCard, DataTable, FormSection, ...) so the layout
// doesn't jump when data arrives — only the content inside each shape fades
// in. Compose these per page rather than writing one-off skeleton JSX.

/** Stands in for a grid of `ContentCard`s (fact-check/article listings, home page). */
export function CardGridSkeleton({ count = 6, className = 'sm:grid-cols-2 lg:grid-cols-3' }: { count?: number; className?: string }) {
  return (
    <div className={`grid gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="aspect-4/3 w-full" />
      ))}
    </div>
  )
}

/** Stands in for a single `StatCard`. */
export function StatCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <Skeleton className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-7 w-14" />
          <Skeleton className="h-3.5 w-24" />
        </div>
      </CardContent>
    </Card>
  )
}

/** Stands in for a row of `StatCard`s. */
export function StatCardRowSkeleton({ count = 4, className = 'sm:grid-cols-2 lg:grid-cols-4' }: { count?: number; className?: string }) {
  return (
    <div className={`grid gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  )
}

/** Stands in for a detail/hero page: title + rule + a few paragraph blocks. */
export function DetailSkeleton({ className = 'max-w-3xl' }: { className?: string }) {
  return (
    <div className={`space-y-4 ${className}`}>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="aspect-16/9 w-full" />
      <div className="space-y-2.5 pt-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  )
}

/** Stands in for a `FormSection` card: heading + a few field-shaped bars. */
export function FormSectionSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-4.5 w-40" />
      </CardHeader>
      <CardContent className="space-y-4">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

/** Stands in for a `DataTable`: header row + a few body rows, matching column count. */
export function TableSkeleton({ columns = 4, rows = 6, caption }: { columns?: number; rows?: number; caption?: string }) {
  return (
    <div className="max-h-[70vh] overflow-auto rounded-lg border border-border bg-card">
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <TableHeader className="sticky top-0 z-10 bg-card">
          <TableRow>
            {Array.from({ length: columns }).map((_, i) => (
              <TableHead key={i}>
                <Skeleton className="h-3.5 w-16" />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, r) => (
            <TableRow key={r} className="odd:bg-transparent even:bg-muted/30">
              {Array.from({ length: columns }).map((_, c) => (
                <TableCell key={c}>
                  <Skeleton className="h-4 w-full max-w-32" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** Stands in for a simple bordered `<ul>` list of rows (MyReports, review queue, activity log). */
export function ListRowsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <ul>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="space-y-2 border-b border-border py-3.5 last:border-0">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3.5 w-1/3" />
        </li>
      ))}
    </ul>
  )
}

/** Generic full-page fallback — used where the surrounding chrome (header/sidebar) may or may not be mounted yet, so it can't assume a layout to match. */
export function PageLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-10">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  )
}
