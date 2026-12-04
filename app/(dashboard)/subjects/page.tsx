import { BookOpen, User, Layers, CalendarDays } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"
import { StatCard } from "@/components/stat-card"
import { subjectBreakdown, subjects, attendanceRecords } from "@/lib/data"

function rateTone(rate: number) {
  if (rate >= 85) return "text-success"
  if (rate >= 75) return "text-foreground"
  return "text-destructive"
}

export default function SubjectsPage() {
  const rows = subjectBreakdown()
  const totalSessions = rows.reduce((a, r) => a + r.sessions, 0)
  const avgRate =
    Math.round(
      (rows.reduce((a, r) => a + r.rate, 0) / rows.length) * 10,
    ) / 10

  return (
    <>
      <PageHeader
        title="Subjects"
        description="Course-wise attendance performance across all departments."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total subjects" value={subjects.length} icon={BookOpen} />
        <StatCard
          label="Sessions recorded"
          value={totalSessions}
          icon={CalendarDays}
        />
        <StatCard
          label="Avg. attendance"
          value={`${avgRate}%`}
          icon={Layers}
          hint={`${attendanceRecords.length.toLocaleString()} total records`}
        />
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Subject</TableHead>
                <TableHead className="hidden md:table-cell">Faculty</TableHead>
                <TableHead className="hidden sm:table-cell">Dept.</TableHead>
                <TableHead className="text-center">Credits</TableHead>
                <TableHead className="w-[200px]">Attendance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                        {s.code.slice(0, 2)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.code} · Sem {s.semester}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <User className="size-3.5" />
                      {s.faculty}
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="text-sm text-muted-foreground">
                      {s.department}
                    </span>
                  </TableCell>
                  <TableCell className="text-center tabular-nums">
                    {s.credits}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Progress value={s.rate} className="h-1.5" />
                      <span
                        className={`w-11 shrink-0 text-right text-sm font-semibold tabular-nums ${rateTone(s.rate)}`}
                      >
                        {s.rate}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
