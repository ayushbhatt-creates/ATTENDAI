
"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  Camera,
  CameraOff,
  CircleStop,
  Check,
  X,
  Save,
  RotateCcw,
  ScanFace,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StatusBadge } from "@/components/status-badge"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  classes,
  subjects,
  type AttendanceStatus,
} from "@/lib/data"

const API_URL = "http://127.0.0.1:8000"

type ApiStudent = {
  id: number
  roll_no: string
  name: string
  face_registered: number
  class_id: string | null
}

type Marks = Record<
  number,
  { status: AttendanceStatus; confidence: number; method: "manual" | "face" }
>

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
}

export function AttendanceConsole() {
  const [classId, setClassId] = useState(classes[0]?.id ?? "")
  const [subjectId, setSubjectId] = useState(
    classes[0]?.subjectIds[0] ?? ""
  )
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toLocaleDateString("en-CA")
  )

  const [roster, setRoster] = useState<ApiStudent[]>([])
  const [marks, setMarks] = useState<Marks>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [streamError, setStreamError] = useState(false)
  const [scanning, setScanning] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const selectedClass = classes.find((item) => item.id === classId)

  const classSubjects = subjects.filter((subject) =>
    selectedClass?.subjectIds.includes(subject.id)
  )

  const present = Object.values(marks).filter(
    (mark) => mark.status === "present"
  ).length

  const absent = Object.values(marks).filter(
    (mark) => mark.status === "absent"
  ).length

  const late = Object.values(marks).filter(
    (mark) => mark.status === "late"
  ).length

  const recognized = Object.keys(marks).length

  useEffect(() => {
    let cancelled = false

    async function loadStudents() {
      setLoading(true)

      try {
        const response = await fetch(`${API_URL}/students`, {
          cache: "no-store",
        })

        if (!response.ok) {
          throw new Error("Could not load students from the backend.")
        }

        const data: ApiStudent[] = await response.json()

        if (!cancelled) {
          setRoster(data)
        }
      } catch (error) {
        console.error(error)

        if (!cancelled) {
          toast.error(
            "Could not load students. Check that the backend is running."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadStudents()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setMarks({})
    setSubjectId(
      classes.find((item) => item.id === classId)?.subjectIds[0] ?? ""
    )
  }, [classId])

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [cameraOn])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraOn(false)
  }, [])

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  async function startCamera() {
    setStreamError(false)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
      })

      streamRef.current = stream
      setCameraOn(true)
    } catch (error) {
      console.error(error)
      setStreamError(true)
      toast.error("Camera unavailable. Check browser camera permission.")
    }
  }

  function setManual(id: number, status: AttendanceStatus) {
    setMarks((previous) => ({
      ...previous,
      [id]: { status, confidence: 100, method: "manual" },
    }))
  }

  async function scanAndMarkFace() {
    if (!videoRef.current || !canvasRef.current || !cameraOn) {
      toast.error("Start the camera before scanning.")
      return
    }

    if (!classId || !subjectId || !attendanceDate) {
      toast.error("Select a class, subject, and date first.")
      return
    }

    const video = videoRef.current
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      toast.error("Camera is not ready yet. Try again.")
      return
    }

    setScanning(true)

    try {
      const canvas = canvasRef.current
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const context = canvas.getContext("2d")

      if (!context) throw new Error("Could not capture a camera frame.")

      context.drawImage(video, 0, 0, canvas.width, canvas.height)

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (value) => value ? resolve(value) : reject(new Error("Could not create image.")),
          "image/jpeg",
          0.9
        )
      })

      const formData = new FormData()
      formData.append("file", blob, "attendance-frame.jpg")

      const response = await fetch(`${API_URL}/recognize-face`, {
        method: "POST",
        body: formData,
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(result.detail || `Recognition failed (HTTP ${response.status}).`)
      }

      if (!result.matched || !result.student) {
        const reason = result.reason === "low_confidence"
          ? "Face not matched confidently. Try better lighting and face the camera."
          : result.reason === "unknown_face"
            ? "This face is not registered."
            : result.reason === "student_not_registered"
              ? "This student's face registration is incomplete."
              : "No reliable face match. Please try again."
        toast.warning(reason)
        return
      }

      const student = result.student as ApiStudent

      if (student.class_id !== classId) {
        toast.error(`${student.name} belongs to a different class.`)
        return
      }

      if (marks[student.id]) {
        toast.info(`${student.name} is already marked in this session.`)
        return
      }

      setMarks((previous) => ({
        ...previous,
        [student.id]: {
          status: "present",
          confidence: result.confidence ?? 0,
          method: "face",
        },
      }))

      toast.success(`Recognized ${student.name} (${student.roll_no}). Present staged.`)
    } catch (error) {
      console.error("Face recognition error:", error)
      toast.error(error instanceof Error ? error.message : "Face recognition failed.")
    } finally {
      setScanning(false)
    }
  }

  function resetSession() {
    setMarks({})
  }

  async function saveSession() {
    if (!subjectId || !classId || !attendanceDate) {
      toast.error("Select a class, subject, and date.")
      return
    }

    const entries = Object.entries(marks)

    if (entries.length === 0) {
      toast.error("Mark at least one student before saving.")
      return
    }

    setSaving(true)

    let savedCount = 0
    let skippedCount = 0
    const failures: string[] = []

    try {
      // Check the database first so records saved earlier (including face scans)
      // are not submitted a second time.
      const params = new URLSearchParams({
        attendance_date: attendanceDate,
        subject_id: subjectId,
        class_id: classId,
      })
      const existingResponse = await fetch(`${API_URL}/attendance?${params.toString()}`, {
        cache: "no-store",
      })

      if (!existingResponse.ok) {
        throw new Error("Could not check existing attendance. Please try again.")
      }

      const existingRecords: Array<{ student_id: number }> = await existingResponse.json()
      const existingStudentIds = new Set(existingRecords.map((record) => record.student_id))

      for (const [studentId, mark] of entries) {
        const numericStudentId = Number(studentId)
        const student = roster.find((item) => item.id === numericStudentId)

        if (!student) {
          failures.push(`Student ${studentId}: student not found`)
          continue
        }

        if (existingStudentIds.has(numericStudentId)) {
          skippedCount += 1
          continue
        }

        try {
          const response = await fetch(`${API_URL}/attendance`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              student_id: student.id,
              subject_id: subjectId,
              class_id: classId,
              attendance_date: attendanceDate,
              status: mark.status,
              method: mark.method,
            }),
          })

          const result = await response.json().catch(() => ({}))

          if (response.status === 409) {
            // Another request may have saved this record after our initial check.
            skippedCount += 1
            existingStudentIds.add(numericStudentId)
            continue
          }

          if (!response.ok) {
            failures.push(`${student.name}: ${result.detail ?? `HTTP ${response.status}`}`)
            continue
          }

          savedCount += 1
          existingStudentIds.add(numericStudentId)
        } catch {
          failures.push(`${student.name}: backend connection failed`)
        }
      }

      if (savedCount > 0) {
        toast.success(`${savedCount} attendance record(s) saved.`)
      }

      if (skippedCount > 0) {
        toast.info(`${skippedCount} student(s) skipped because attendance already exists for this subject and date.`)
      }

      if (failures.length > 0) {
        toast.error(`${failures.length} record(s) could not be saved. Check the details in the console.`, {
          duration: 6000,
        })
        console.error("Attendance save errors:", failures)
      }

      // Remove successfully saved and already-existing entries from the pending
      // session, while keeping entries that genuinely failed so they can be retried.
      if (savedCount > 0 || skippedCount > 0) {
        const failedIds = new Set<number>()
        for (const message of failures) {
          const failedStudent = roster.find((student) => message.startsWith(`${student.name}:`))
          if (failedStudent) failedIds.add(failedStudent.id)
        }
        setMarks((previous) => Object.fromEntries(
          Object.entries(previous).filter(([id]) => failedIds.has(Number(id)))
        ) as Marks)
      }
    } catch (error) {
      console.error("Attendance session save failed:", error)
      toast.error(error instanceof Error ? error.message : "Could not save attendance session.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Class
          </label>
          <Select
  value={classId}
  onValueChange={(value) => setClassId(value ?? "")}
>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select class" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {classes.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} · {item.department}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Subject
          </label>
          <Select
  value={subjectId}
  onValueChange={(value) => setSubjectId(value ?? "")}
>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {classSubjects.map((subject) => (
                  <SelectItem key={subject.id} value={subject.id}>
                    {subject.code} · {subject.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Attendance date
          </label>
          <input
            type="date"
            value={attendanceDate}
            onChange={(event) => setAttendanceDate(event.target.value)}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-3">
          <Card className="overflow-hidden py-0">
            <CardContent className="p-0">
              <div className="relative aspect-video w-full overflow-hidden bg-sidebar">
                {cameraOn && (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="size-full object-cover"
                  />
                )}

                {(!cameraOn || streamError) && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sidebar-foreground/70">
                    <CameraOff className="size-10" />
                    <p className="text-sm">
                      {streamError
                        ? "Camera unavailable"
                        : "Camera is off"}
                    </p>
                  </div>
                )}

                {cameraOn && (
                  <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-primary/60" />
                )}

                <div className="absolute left-4 top-4 rounded-full bg-background/85 px-3 py-1 text-xs font-medium backdrop-blur">
                  {cameraOn ? "Camera ready" : "Camera off"}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
            <ScanFace className="mr-2 inline size-4" />
            Start the camera, select a class and subject, then scan one person at a time.
            A successful match stages Present; review the roster and click Save session.
          </div>
          <canvas ref={canvasRef} className="hidden" />

          <div className="flex flex-wrap items-center gap-2">
            {!cameraOn ? (
              <Button onClick={startCamera}>
                <Camera data-icon="inline-start" />
                Start camera
              </Button>
            ) : (
              <Button variant="outline" onClick={stopCamera}>
                <CircleStop data-icon="inline-start" />
                Stop camera
              </Button>
            )}

            <Button
              onClick={scanAndMarkFace}
              disabled={!cameraOn || scanning || saving || loading}
            >
              <ScanFace data-icon="inline-start" />
              {scanning ? "Recognizing..." : "Scan & mark present"}
            </Button>

            <Button
              variant="ghost"
              onClick={resetSession}
              disabled={recognized === 0 || saving}
            >
              <RotateCcw data-icon="inline-start" />
              Reset marks
            </Button>

            <Button
              className="ml-auto"
              onClick={saveSession}
              disabled={recognized === 0 || saving || loading}
            >
              <Save data-icon="inline-start" />
              {saving ? "Saving..." : "Save session"}
            </Button>
          </div>
        </div>

        <Card className="lg:col-span-2">
          <CardContent className="flex h-full flex-col gap-4 p-4">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Students", value: roster.length },
                { label: "Present", value: present },
                { label: "Absent", value: absent },
                { label: "Late", value: late },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border bg-muted/30 p-2 text-center"
                >
                  <p className="text-xs text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-lg font-semibold tabular-nums">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              Marked: {recognized} of {roster.length} students
            </p>

            <ScrollArea className="h-[420px] pr-3">
              <div className="flex flex-col gap-1">
                {loading && (
                  <p className="p-4 text-sm text-muted-foreground">
                    Loading students from database...
                  </p>
                )}

                {!loading && roster.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">
                    No students found. Add students on the Students page first.
                  </p>
                )}

                {roster.map((student) => {
                  const mark = marks[student.id]

                  return (
                    <div
                      key={student.id}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border border-transparent px-2 py-2",
                        mark && "bg-muted/40"
                      )}
                    >
                      <Avatar className="size-9">
                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                          {initials(student.name)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {student.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {student.roll_no}
                          {!student.face_registered &&
                            " · face not enrolled"}
                        </p>
                      </div>

                      {mark ? (
                        <div className="flex flex-col items-end gap-1">
                          <StatusBadge status={mark.status} />
                          <span className="text-[10px] text-muted-foreground">
                            {mark.method === "face" ? "Face recognition" : "Manual"}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setMarks((previous) => {
                                const next = { ...previous }
                                delete next[student.id]
                                return next
                              })
                            }
                          >
                            Undo
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            className="text-success hover:text-success"
                            aria-label={`Mark ${student.name} present`}
                            onClick={() =>
                              setManual(student.id, "present")
                            }
                          >
                            <Check />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            aria-label={`Mark ${student.name} absent`}
                            onClick={() =>
                              setManual(student.id, "absent")
                            }
                          >
                            <X />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setManual(student.id, "late")
                            }
                          >
                            Late
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
