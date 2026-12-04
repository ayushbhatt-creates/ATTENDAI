import { CheckCircle2, Clock, XCircle } from "lucide-react"
import { cn } from "cn"
import type { AttendanceStatus } from "@/lib/data"

const map = {
  present: {
    label: "Present",
    icon: CheckCircle2,
    className: "bg-success/12 text-success",
  },
  late: {
    label: "Late",
    icon: Clock,
    className: "bg-warning/15 text-warning-foreground",
  },
  absent: {
    label: "Absent",
    icon: XCircle,
    className: "bg-destructive/12 text-destructive",
  },
} as const

export function StatusBadge({
  status,
  className,
}: {
  status: AttendanceStatus
  className?: string
}) {
  const cfg = map[status]
  const Icon = cfg.icon
  return (
    <span
      className={cn(
        "inline-flex h-6 w-fit items-center gap-1.5 rounded-full px-2 text-xs font-medium",
        cfg.className,
        className,
      )}
    >
      <Icon className="size-3.5" />
      {cfg.label}
    </span>
  )
}
