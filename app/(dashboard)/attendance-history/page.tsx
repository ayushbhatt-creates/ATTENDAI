
"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { RefreshCw, Search, ClipboardList } from "lucide-react"

const API_URL = "http://127.0.0.1:8000"

type AttendanceRecord = {
  id: number
  student_id: number
  student_name: string
  roll_no: string
  subject_id: string
  class_id: string
  attendance_date: string
  status: "present" | "absent" | "late"
  method: string
  marked_at?: string
}

export default function AttendanceHistoryPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [date, setDate] = useState("")
  const [subject, setSubject] = useState("all")
  const [classId, setClassId] = useState("all")
  const [status, setStatus] = useState("all")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const loadRecords = useCallback(async () => {
    setLoading(true)
    setError("")

    try {
      const response = await fetch(`${API_URL}/attendance`, {
        cache: "no-store",
      })

      if (!response.ok) {
        throw new Error(`Could not load records (${response.status}).`)
      }

      const data = await response.json()

      if (!Array.isArray(data)) {
        throw new Error("Unexpected response from the attendance API.")
      }

      setRecords(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load attendance."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadRecords()
  }, [loadRecords])

  const subjects = useMemo(
    () => [...new Set(records.map((r) => r.subject_id))].sort(),
    [records]
  )

  const classes = useMemo(
    () => [...new Set(records.map((r) => r.class_id))].sort(),
    [records]
  )

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase()

    return records.filter((record) => {
      const matchesDate = !date || record.attendance_date === date
      const matchesSubject =
        subject === "all" || record.subject_id === subject
      const matchesClass = classId === "all" || record.class_id === classId
      const matchesStatus = status === "all" || record.status === status
      const matchesSearch =
        !query ||
        (record.student_name ?? "").toLowerCase().includes(query) ||
        (record.roll_no ?? "").toLowerCase().includes(query)

      return (
        matchesDate &&
        matchesSubject &&
        matchesClass &&
        matchesStatus &&
        matchesSearch
      )
    })
  }, [records, date, subject, classId, status, search])

  const present = filteredRecords.filter((r) => r.status === "present").length
  const absent = filteredRecords.filter((r) => r.status === "absent").length
  const late = filteredRecords.filter((r) => r.status === "late").length

  const attendanceRate =
    filteredRecords.length > 0
      ? Math.round((present / filteredRecords.length) * 100)
      : 0

  function clearFilters() {
    setDate("")
    setSubject("all")
    setClassId("all")
    setStatus("all")
    setSearch("")
  }

  const selectClass =
    "h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="size-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">
              Attendance History
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Search, filter, and review saved attendance records.
          </p>
        </div>

        <button
          onClick={() => void loadRecords()}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Records", value: filteredRecords.length },
          { label: "Present", value: present },
          { label: "Absent", value: absent },
          { label: "Late", value: late },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {loading ? "—" : item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Filters</h2>
          <button
            onClick={clearFilters}
            className="text-sm text-primary hover:underline"
          >
            Clear all
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or roll number..."
            className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={selectClass}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Subject</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={selectClass}
            >
              <option value="all">All subjects</option>
              {subjects.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Class</span>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className={selectClass}
            >
              <option value="all">All classes</option>
              {classes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={selectClass}
            >
              <option value="all">All statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
            </select>
          </label>
        </div>

        <p className="text-xs text-muted-foreground">
          Attendance rate in filtered results: {attendanceRate}%
        </p>
      </section>

      {error && (
        <div className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive">
          {error} Check that your FastAPI backend is running.
        </div>
      )}

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-4">
          <h2 className="font-semibold">Attendance records</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Showing {filteredRecords.length} of {records.length} records
          </p>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Loading records from SQLite...
          </p>
        ) : filteredRecords.length === 0 ? (
          <div className="p-10 text-center">
            <ClipboardList className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No attendance records found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try changing your filters or search terms.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  {[
                    "Student",
                    "Roll No.",
                    "Date",
                    "Subject",
                    "Class",
                    "Status",
                    "Method",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="border-t hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {record.student_name || `Student ${record.student_id}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {record.roll_no || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {record.attendance_date}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {record.subject_id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {record.class_id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                          record.status === "present"
                            ? "bg-green-100 text-green-800"
                            : record.status === "absent"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 capitalize">
                      {record.method || "manual"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
