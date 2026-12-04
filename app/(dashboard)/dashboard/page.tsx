
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Users,
  ScanFace,
  UserCheck,
  TrendingUp,
  ArrowRight,
  AlertTriangle,
} from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { StatCard } from "@/components/stat-card"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card"

type DashboardStats = {
  totalStudents: number
  registeredFaces: number
  presentToday: number
  absentToday: number
  lateToday: number
  attendanceRecordsToday: number
  totalAttendanceRecords: number
  avgAttendance: number
}

const emptyStats: DashboardStats = {
  totalStudents: 0,
  registeredFaces: 0,
  presentToday: 0,
  absentToday: 0,
  lateToday: 0,
  attendanceRecordsToday: 0,
  totalAttendanceRecords: 0,
  avgAttendance: 0,
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadDashboardStats() {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/dashboard/stats",
          { cache: "no-store" }
        )

        if (!response.ok) {
          throw new Error("Failed to load dashboard statistics")
        }

        const data: DashboardStats = await response.json()

        if (!cancelled) {
          setStats(data)
          setLoadError(false)
        }
      } catch (error) {
        console.error("Failed to load dashboard stats:", error)

        if (!cancelled) {
          setLoadError(true)
        }
      }
    }

    void loadDashboardStats()

    return () => {
      cancelled = true
    }
  }, [])

  const currentStats = stats ?? emptyStats

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Today's attendance overview across all classes and departments."
      >
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/records" />}
        >
          View records
        </Button>

        <Button
          nativeButton={false}
          render={<Link href="/mark-attendance" />}
        >
          <ScanFace data-icon="inline-start" />
          Mark attendance
        </Button>
      </PageHeader>

      {loadError && (
        <p className="text-sm text-destructive">
          Could not load live statistics. Make sure the Python backend is running.
        </p>
      )}

      {!stats && !loadError && (
        <p className="text-sm text-muted-foreground">
          Loading live dashboard statistics...
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total students"
          value={currentStats.totalStudents}
          icon={Users}
          hint="Students stored in the database"
        />

        <StatCard
          label="Present today"
          value={currentStats.presentToday}
          icon={UserCheck}
          hint={`${currentStats.absentToday} absent · ${currentStats.lateToday} late`}
        />

        <StatCard
          label="Faces registered"
          value={`${currentStats.registeredFaces}/${currentStats.totalStudents}`}
          icon={ScanFace}
          hint="Enrolled for recognition"
        />

        <StatCard
          label="Avg. attendance"
          value={`${currentStats.avgAttendance}%`}
          icon={TrendingUp}
          hint="Based on recorded attendance"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Attendance trend</CardTitle>
            <CardDescription>
              Attendance trends will appear when historical attendance data is available.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-48 items-center justify-center">
            <p className="text-sm text-muted-foreground">
              No historical attendance data to display yet.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status distribution</CardTitle>
            <CardDescription>
              Summary of recorded attendance.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {currentStats.totalAttendanceRecords === 0 ? (
              <div className="flex min-h-40 items-center justify-center text-center">
                <p className="text-sm text-muted-foreground">
                  No attendance records yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    label: "Present",
                    value: currentStats.presentToday,
                  },
                  {
                    label: "Absent",
                    value: currentStats.absentToday,
                  },
                  {
                    label: "Late",
                    value: currentStats.lateToday,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border bg-muted/30 p-2.5 text-center"
                  >
                    <p className="text-xs text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent recognitions</CardTitle>
            <CardDescription>
              Latest attendance activity.
            </CardDescription>
            <CardAction>
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href="/records" />}
              >
                All
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex min-h-24 items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Attendance activity will appear here once records are created.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-warning-foreground" />
              Low attendance watchlist
            </CardTitle>
            <CardDescription>
              Students below the 75% attendance threshold.
            </CardDescription>
            <CardAction>
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href="/students" />}
              >
                All
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex min-h-24 items-center justify-center">
            <p className="text-sm text-muted-foreground">
              The watchlist will appear once attendance records are available.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
