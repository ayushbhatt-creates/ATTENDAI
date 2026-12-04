import Link from "next/link"
import { Users, MapPin, BookOpen, ScanFace, ArrowRight } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { classes, studentsInClass, getSubject } from "@/lib/data"

export default function ClassesPage() {
  return (
    <>
      <PageHeader
        title="Classes"
        description="All class groups, their advisors, subjects and live attendance health."
      >
        <Button
  nativeButton={false}
  render={<Link href="/mark-attendance" />}
>
  <ScanFace data-icon="inline-start" />
  Start a session
</Button>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {classes.map((cls) => {
          const roster = studentsInClass(cls.id)
          const registered = roster.filter((s) => s.faceRegistered).length
          const avg =
            roster.length === 0
              ? 0
              : Math.round(
                  (roster.reduce((a, s) => a + s.attendanceRate, 0) /
                    roster.length) *
                    10,
                ) / 10
          return (
            <Card key={cls.id} className="gap-0">
              <CardHeader className="border-b [.border-b]:pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary font-semibold">
                    {cls.name.split(" ")[0]}
                  </div>
                  <div>
                    <CardTitle className="text-base">{cls.name}</CardTitle>
                    <CardDescription>
                      {cls.department} · {cls.year}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 pt-5">
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="size-4" />
                    <span className="text-foreground">{roster.length}</span>{" "}
                    students
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ScanFace className="size-4" />
                    <span className="text-foreground">{registered}</span>{" "}
                    enrolled
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="size-4" />
                    {cls.room}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="size-4" />
                    {cls.subjectIds.length} subjects
                  </div>
                </dl>

                <div className="flex flex-wrap gap-1.5">
                  {cls.subjectIds.map((id) => (
                    <span
                      key={id}
                      className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {getSubject(id)?.code}
                    </span>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Avg. attendance
                    </span>
                    <span className="font-semibold tabular-nums">{avg}%</span>
                  </div>
                  <Progress value={avg} className="h-1.5" />
                </div>

                <div className="flex items-center justify-between border-t pt-4 text-sm">
                  <span className="text-muted-foreground">
                    Advisor · {cls.advisor}
                  </span>
                  <Button
  variant="outline"
  nativeButton={false}
  render={<Link href="/some-page" />}
>
  View
</Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </>
  )
}
