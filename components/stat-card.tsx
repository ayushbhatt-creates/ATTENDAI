import type { LucideIcon } from "lucide-react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { cn } from "cn"
import { Card, CardContent } from "@/components/ui/card"

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
}: {
  label: string
  value: string | number
  icon: LucideIcon
  hint?: string
  trend?: { value: string; up: boolean }
}) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/8 text-primary">
            <Icon className="size-[18px]" />
          </span>
        </div>
        <div className="flex items-end gap-2">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {value}
          </span>
          {trend && (
            <span
              className={cn(
                "mb-1 inline-flex items-center gap-0.5 text-xs font-medium",
                trend.up ? "text-success" : "text-destructive",
              )}
            >
              {trend.up ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}
              {trend.value}
            </span>
          )}
        </div>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  )
}
