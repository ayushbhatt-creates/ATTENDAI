"use client"

import { useMemo, useState } from "react"
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ScanFace,
  Hand,
  Download,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty"
import { StatusBadge } from "@/components/status-badge"
import {
  attendanceRecords,
  classes,
  subjects,
  getStudent,
  getSubject,
  getClass,
} from "@/lib/data"

const PAGE_SIZE = 12

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
}

export function RecordsView() {
  const [query, setQuery] = useState("")
  const [classFilter, setClassFilter] = useState("all")
  const [subjectFilter, setSubjectFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [page, setPage] = useState(1)

  const enriched = useMemo(
    () =>
      attendanceRecords.map((r) => ({
        ...r,
        student: getStudent(r.studentId)!,
        subject: getSubject(r.subjectId)!,
        klass: getClass(r.classId)!,
      })),
    [],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return enriched.filter((r) => {
      const mq =
        !q ||
        r.student.name.toLowerCase().includes(q) ||
        r.student.rollNo.toLowerCase().includes(q)
      const mc = classFilter === "all" || r.classId === classFilter
      const ms = subjectFilter === "all" || r.subjectId === subjectFilter
      const mst = statusFilter === "all" || r.status === statusFilter
      return mq && mc && ms && mst
    })
  }, [enriched, query, classFilter, subjectFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const pageRows = filtered.slice(
    (current - 1) * PAGE_SIZE,
    current * PAGE_SIZE,
  )

  const availableSubjects =
    classFilter === "all"
      ? subjects
      : subjects.filter((s) =>
          getClass(classFilter)?.subjectIds.includes(s.id),
        )

  function resetPage<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v)
      setPage(1)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto]">
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search student…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
          />
        </InputGroup>

        <Select value={classFilter} onValueChange={resetPage(setClassFilter)}>
          <SelectTrigger className="w-full lg:w-[140px]">
            <SelectValue placeholder="Class" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          value={subjectFilter}
          onValueChange={resetPage(setSubjectFilter)}
        >
          <SelectTrigger className="w-full lg:w-[150px]">
            <SelectValue placeholder="Subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All subjects</SelectItem>
              {availableSubjects.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.code}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={resetPage(setStatusFilter)}>
          <SelectTrigger className="w-full lg:w-[130px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="present">Present</SelectItem>
              <SelectItem value="late">Late</SelectItem>
              <SelectItem value="absent">Absent</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          onClick={() => toast.success("Records exported as CSV")}
        >
          <Download data-icon="inline-start" />
          <span className="hidden sm:inline">Export</span>
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Student</TableHead>
              <TableHead className="hidden md:table-cell">Subject</TableHead>
              <TableHead className="hidden lg:table-cell">Date</TableHead>
              <TableHead className="hidden sm:table-cell">Method</TableHead>
              <TableHead className="hidden xl:table-cell text-center">
                Confidence
              </TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-muted text-muted-foreground text-[10px] font-semibold">
                        {initials(r.student.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {r.student.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {r.student.rollNo} · {r.klass.name}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <span className="text-sm">{r.subject.code}</span>
                  <span className="block text-xs text-muted-foreground">
                    {r.subject.name}
                  </span>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {r.date}
                  </span>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {r.method === "face" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ScanFace className="size-3.5" />
                      Face
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Hand className="size-3.5" />
                      Manual
                    </span>
                  )}
                </TableCell>
                <TableCell className="hidden xl:table-cell text-center">
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {r.confidence > 0 ? `${r.confidence}%` : "—"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end">
                    <StatusBadge status={r.status} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filtered.length === 0 && (
          <Empty className="py-12">
            <EmptyTitle>No records match</EmptyTitle>
            <EmptyDescription>
              Adjust the filters to see attendance records.
            </EmptyDescription>
          </Empty>
        )}
      </div>

      {filtered.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {current} of {totalPages} · {filtered.length.toLocaleString()}{" "}
            records
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={current <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft data-icon="inline-start" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={current >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
