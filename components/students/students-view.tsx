
"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Search,
  UserPlus,
  ScanFace,
  CircleSlash,
  Filter,
  Pencil,
  Trash2,
  Camera,
  CameraOff,
  CheckCircle2,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty"
import {
  classes,
  getClass,
  type Student,
} from "@/lib/data"

const API_URL = "http://127.0.0.1:8000"

type StudentForm = {
  rollNo: string
  name: string
  email: string
  phone: string
  classId: string
}

const emptyForm: StudentForm = {
  rollNo: "",
  name: "",
  email: "",
  phone: "",
  classId: classes[0]?.id ?? "",
}

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
}

function rateColor(rate: number) {
  if (rate >= 85) return "text-success"
  if (rate >= 75) return "text-foreground"
  return "text-destructive"
}

export function StudentsView() {
  const [list, setList] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [query, setQuery] = useState("")
  const [classFilter, setClassFilter] = useState("all")
  const [faceFilter, setFaceFilter] = useState("all")

  const [open, setOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<StudentForm>(emptyForm)

  // FACE REGISTRATION CAMERA STATE
  const [faceDialogOpen, setFaceDialogOpen] = useState(false)
  const [faceStudent, setFaceStudent] = useState<Student | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [capturedImages, setCapturedImages] = useState<File[]>([])
  const [registeringFace, setRegisteringFace] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // LOAD STUDENTS FROM SQLITE THROUGH FASTAPI
  const loadStudents = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/students`, {
        cache: "no-store",
      })

      if (!response.ok) {
        throw new Error("Failed to load students")
      }

      const data = await response.json()

      const mappedStudents: Student[] = data.map((s: {
        id: number
        roll_no: string
        name: string
        email: string | null
        phone: string | null
        department: string | null
        semester: number | null
        class_id: string | null
        face_registered: number
        created_at: string
      }) => ({
        id: String(s.id),
        rollNo: s.roll_no,
        name: s.name,
        email: s.email ?? "",
        phone: s.phone ?? "",
        department: s.department ?? "",
        classId: s.class_id ?? "",
        semester: s.semester ?? 0,
        faceRegistered: Boolean(s.face_registered),
        enrolledAt: s.created_at,
        parentPhone: "",
        attendanceRate: 0,
      }))

      setList(mappedStudents)
    } catch (error) {
      console.error(error)
      toast.error("Could not load students. Check the backend.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  // SEARCH AND FILTER
  const filtered = useMemo(() => {
    return list.filter((s) => {
      const q = query.trim().toLowerCase()

      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)

      const matchesClass =
        classFilter === "all" || s.classId === classFilter

      const matchesFace =
        faceFilter === "all" ||
        (faceFilter === "registered"
          ? s.faceRegistered
          : !s.faceRegistered)

      return matchesQuery && matchesClass && matchesFace
    })
  }, [list, query, classFilter, faceFilter])

  // ADD STUDENT
  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const formElement = e.currentTarget
    const form = new FormData(formElement)

    const name = String(form.get("name") || "").trim()
    const rollNo = String(form.get("rollNo") || "").trim()
    const classId = String(form.get("classId") || classes[0]?.id || "")
    const email = String(form.get("email") || "").trim()
    const phone = String(form.get("phone") || "").trim()

    if (!name || !rollNo) {
      toast.error("Please enter the name and roll number.")
      return
    }

    const cls = getClass(classId)

    if (!cls) {
      toast.error("Please select a valid class.")
      return
    }

    setSaving(true)

    try {
      const response = await fetch(`${API_URL}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roll_no: rollNo,
          name,
          email,
          phone,
          department: cls.department,
          semester: cls.semester,
          class_id: classId,
        }),
      })

      if (response.status === 409) {
        toast.error("That roll number already exists.")
        return
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || "Could not save student.")
      }

      await loadStudents()
      formElement.reset()
      setOpen(false)
      toast.success("Student added successfully.")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save student."
      )
    } finally {
      setSaving(false)
    }
  }

  // OPEN EDIT DIALOG
  function openEdit(student: Student) {
    setEditingId(student.id)

    setEditForm({
      rollNo: student.rollNo,
      name: student.name,
      email: student.email,
      phone: student.phone,
      classId: student.classId || classes[0]?.id || "",
    })

    setEditOpen(true)
  }

  // UPDATE STUDENT
  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!editingId) return

    const name = editForm.name.trim()
    const rollNo = editForm.rollNo.trim()
    const cls = getClass(editForm.classId)

    if (!name || !rollNo) {
      toast.error("Name and roll number are required.")
      return
    }

    if (!cls) {
      toast.error("Please select a valid class.")
      return
    }

    setSaving(true)

    try {
      const response = await fetch(
        `${API_URL}/students/${editingId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roll_no: rollNo,
            name,
            email: editForm.email.trim(),
            phone: editForm.phone.trim(),
            department: cls.department,
            semester: cls.semester,
            class_id: editForm.classId,
          }),
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(
          errorData?.detail || "Could not update student."
        )
      }

      await loadStudents()
      setEditOpen(false)
      setEditingId(null)
      toast.success("Student updated successfully.")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Update failed."
      )
    } finally {
      setSaving(false)
    }
  }

  // FACE REGISTRATION: OPEN CAMERA DIALOG
  function openFaceRegistration(student: Student) {
    setFaceStudent(student)
    setCapturedImages([])
    setFaceDialogOpen(true)
  }

  // START WEBCAM
  async function startCamera() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is not supported in this browser.")
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraActive(true)
    } catch (error) {
      console.error(error)
      toast.error(
        error instanceof Error ? error.message : "Could not access the webcam."
      )
    }
  }

  // STOP WEBCAM AND RELEASE CAMERA PERMISSION
  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraActive(false)
  }

  // CAPTURE ONE FACE IMAGE
  async function captureFaceImage() {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas || !cameraActive) {
      toast.error("Start the camera before capturing images.")
      return
    }
    if (capturedImages.length >= 10) {
      toast.error("You can capture a maximum of 10 images.")
      return
    }
    if (!video.videoWidth || !video.videoHeight) {
      toast.error("Camera is not ready yet. Please wait a moment.")
      return
    }

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext("2d")
    if (!context) {
      toast.error("Could not process the camera image.")
      return
    }

    // Mirror the preview so the captured image matches what the student sees.
    context.save()
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    context.restore()

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9)
    )
    if (!blob) {
      toast.error("Could not capture the image. Please try again.")
      return
    }

    const imageFile = new File(
      [blob],
      `face-${Date.now()}-${capturedImages.length + 1}.jpg`,
      { type: "image/jpeg" }
    )
    setCapturedImages((current) => [...current, imageFile])
    toast.success(`Image captured (${capturedImages.length + 1}/10).`)
  }

  // UPLOAD CAPTURED IMAGES TO FASTAPI AND REGISTER THE FACE
  async function handleFaceRegistration() {
    if (!faceStudent) return
    if (capturedImages.length < 5) {
      toast.error("Please capture at least 5 images for reliable registration.")
      return
    }

    setRegisteringFace(true)
    try {
      const formData = new FormData()
      capturedImages.forEach((file) => formData.append("files", file))

      const response = await fetch(
        `${API_URL}/students/${faceStudent.id}/register-face`,
        { method: "POST", body: formData }
      )
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.detail || "Face registration failed.")
      }

      await loadStudents()
      stopCamera()
      setFaceDialogOpen(false)
      setFaceStudent(null)
      setCapturedImages([])
      toast.success("Face registered successfully.")
    } catch (error) {
      console.error(error)
      toast.error(
        error instanceof Error ? error.message : "Face registration failed."
      )
    } finally {
      setRegisteringFace(false)
    }
  }

  // DELETE STUDENT
  async function handleDelete(student: Student) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name} (${student.rollNo})?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/students/${student.id}`,
        { method: "DELETE" }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(
          errorData?.detail || "Could not delete student."
        )
      }

      await loadStudents()
      toast.success("Student deleted successfully.")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Delete failed."
      )
    }
  }

  return (
    <div className="flex flex-col gap-4">

      {/* SEARCH, FILTERS AND ADD */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

        <div className="sm:max-w-xs sm:flex-1">
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search by name, roll no, email…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </InputGroup>
        </div>

        <div className="flex items-center gap-2">

          <Select
            value={classFilter}
            onValueChange={(value) => setClassFilter(value ?? "all")}
          >
            <SelectTrigger className="w-[150px]">
              <Filter className="text-muted-foreground" />
              <SelectValue />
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
            value={faceFilter}
            onValueChange={(value) => setFaceFilter(value ?? "all")}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All faces</SelectItem>
                <SelectItem value="registered">Registered</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* ADD STUDENT DIALOG */}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              render={
                <Button className="ml-auto shrink-0">
                  <UserPlus data-icon="inline-start" />
                  <span className="hidden sm:inline">Add student</span>
                </Button>
              }
            />

            <DialogContent>
              <form onSubmit={handleAdd}>
                <DialogHeader>
                  <DialogTitle>Add new student</DialogTitle>
                  <DialogDescription>
                    Enroll a new student into AttendAI.
                  </DialogDescription>
                </DialogHeader>

                <FieldGroup className="py-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="name">Full name</FieldLabel>
                      <Input
                        id="name"
                        name="name"
                        placeholder="Priya Sharma"
                        required
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="rollNo">Roll number</FieldLabel>
                      <Input
                        id="rollNo"
                        name="rollNo"
                        placeholder="CSEA011"
                        required
                      />
                    </Field>
                  </div>

                  <Field>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="student@college.edu"
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="classId">Class</FieldLabel>
                      <Select
                        name="classId"
                        defaultValue={classes[0]?.id}
                      >
                        <SelectTrigger id="classId" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {classes.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name} · {c.department}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="phone">Phone</FieldLabel>
                      <Input
                        id="phone"
                        name="phone"
                        placeholder="+91 90000 00000"
                      />
                    </Field>
                  </div>
                </FieldGroup>

                <DialogFooter>
                  <DialogClose
                    render={<Button variant="outline" type="button" />}
                  >
                    Cancel
                  </DialogClose>

                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Add student"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* STUDENT TABLE */}
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Student</TableHead>
              <TableHead className="hidden md:table-cell">Class</TableHead>
              <TableHead className="hidden lg:table-cell">Semester</TableHead>
              <TableHead>Face</TableHead>
              <TableHead className="w-[180px]">Attendance</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filtered.map((s) => {
              const cls = getClass(s.classId)

              return (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {initials(s.name)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {s.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {s.rollNo} · {s.department}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="hidden md:table-cell">
                    <span className="text-sm">{cls?.name ?? s.classId}</span>
                  </TableCell>

                  <TableCell className="hidden lg:table-cell">
                    <span className="text-sm text-muted-foreground">
                      Sem {s.semester}
                    </span>
                  </TableCell>

                  <TableCell>
                    {s.faceRegistered ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                        <ScanFace className="size-3.5" />
                        <span className="hidden sm:inline">Registered</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <CircleSlash className="size-3.5" />
                        <span className="hidden sm:inline">Pending</span>
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Progress value={s.attendanceRate} className="h-1.5" />
                      <span
                        className={cn(
                          "w-11 shrink-0 text-right text-sm font-semibold tabular-nums",
                          rateColor(s.attendanceRate)
                        )}
                      >
                        {s.attendanceRate}%
                      </span>
                    </div>
                  </TableCell>

                  {/* EDIT AND DELETE ACTIONS */}
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={s.faceRegistered ? "Register face again" : "Register face"}
                        onClick={() => openFaceRegistration(s)}
                      >
                        <ScanFace className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Edit student"
                        onClick={() => openEdit(s)}
                      >
                        <Pencil className="size-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete student"
                        className="text-destructive hover:text-destructive"
                        onClick={() => void handleDelete(s)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        {filtered.length === 0 && (
          <Empty className="py-12">
            <EmptyTitle>
              {loading ? "Loading students..." : "No students found"}
            </EmptyTitle>
            <EmptyDescription>
              {loading
                ? "Fetching student records from the database."
                : "Try adjusting your search or filters."}
            </EmptyDescription>
          </Empty>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {list.length} students
      </p>

      {/* FACE REGISTRATION DIALOG */}
      <Dialog
        open={faceDialogOpen}
        onOpenChange={(nextOpen) => {
          setFaceDialogOpen(nextOpen)
          if (!nextOpen) {
            stopCamera()
            setCapturedImages([])
            setFaceStudent(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Register student face</DialogTitle>
            <DialogDescription>
              {faceStudent
                ? `Capture 5–10 clear images for ${faceStudent.name} (${faceStudent.rollNo}).`
                : "Capture clear images of the student."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full scale-x-[-1] object-cover"
              />
              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <CameraOff className="size-10" />
                  <p className="text-sm">Camera is off</p>
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Images captured: <span className="font-semibold text-foreground">{capturedImages.length}/10</span>
              </p>
              {capturedImages.length >= 5 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                  <CheckCircle2 className="size-3.5" /> Ready to register
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Keep the face centered and well lit. Capture a few images with small changes in head angle. Only register this student's face with their permission.
            </p>

            <div className="flex flex-wrap gap-2">
              {!cameraActive ? (
                <Button type="button" onClick={() => void startCamera()}>
                  <Camera className="mr-2 size-4" /> Start camera
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void captureFaceImage()}
                    disabled={capturedImages.length >= 10}
                  >
                    <Camera className="mr-2 size-4" /> Capture image
                  </Button>
                  <Button type="button" variant="ghost" onClick={stopCamera}>
                    <CameraOff className="mr-2 size-4" /> Stop camera
                  </Button>
                </>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                stopCamera()
                setFaceDialogOpen(false)
                setCapturedImages([])
                setFaceStudent(null)
              }}
              disabled={registeringFace}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleFaceRegistration()}
              disabled={registeringFace || capturedImages.length < 5}
            >
              {registeringFace ? "Registering..." : `Register face (${capturedImages.length})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT STUDENT DIALOG */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <form onSubmit={handleUpdate}>
            <DialogHeader>
              <DialogTitle>Edit student</DialogTitle>
              <DialogDescription>
                Update the student's information. Changes will be saved in SQLite.
              </DialogDescription>
            </DialogHeader>

            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="edit-name">Full name</FieldLabel>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-roll">Roll number</FieldLabel>
                <Input
                  id="edit-roll"
                  value={editForm.rollNo}
                  onChange={(e) =>
                    setEditForm({ ...editForm, rollNo: e.target.value })
                  }
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-email">Email</FieldLabel>
                <Input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-phone">Phone</FieldLabel>
                <Input
                  id="edit-phone"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-class">Class</FieldLabel>
                <select
                  id="edit-class"
                  value={editForm.classId}
                  onChange={(e) =>
                    setEditForm({ ...editForm, classId: e.target.value })
                  }
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.department}
                    </option>
                  ))}
                </select>
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={saving}>
                {saving ? "Updating..." : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  )
}
