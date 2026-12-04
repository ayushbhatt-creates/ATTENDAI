export type AttendanceStatus = "present" | "absent" | "late"
export type AttendanceMethod = "face" | "manual"

export type Student = {
  id: string
  rollNo: string
  name: string
  email: string
  phone: string
  department: string
  classId: string
  semester: number
  faceRegistered: boolean
  enrolledAt: string
  parentPhone: string
  attendanceRate: number
}

export type ClassGroup = {
  id: string
  name: string
  department: string
  semester: number
  year: string
  room: string
  advisor: string
  subjectIds: string[]
}

export type Subject = {
  id: string
  code: string
  name: string
  department: string
  semester: number
  faculty: string
  credits: number
}

export type AttendanceRecord = {
  id: string
  studentId: string
  subjectId: string
  classId: string
  date: string
  status: AttendanceStatus
  method: AttendanceMethod
  time: string
  confidence: number
}

export const departments = [
  "Computer Science",
  "Electronics",
  "Mechanical",
  "Information Tech",
]

export const subjects: Subject[] = [
  { id: "sub-1", code: "CS301", name: "Data Structures", department: "Computer Science", semester: 3, faculty: "Dr. Anita Rao", credits: 4 },
  { id: "sub-2", code: "CS302", name: "Operating Systems", department: "Computer Science", semester: 3, faculty: "Prof. Vikram Sen", credits: 4 },
  { id: "sub-3", code: "CS303", name: "Database Systems", department: "Computer Science", semester: 3, faculty: "Dr. Meera Iyer", credits: 3 },
  { id: "sub-4", code: "CS304", name: "Computer Networks", department: "Computer Science", semester: 3, faculty: "Prof. Rahul Nair", credits: 3 },
  { id: "sub-5", code: "EC201", name: "Digital Circuits", department: "Electronics", semester: 2, faculty: "Dr. Sunil Kapoor", credits: 4 },
  { id: "sub-6", code: "EC202", name: "Signals & Systems", department: "Electronics", semester: 2, faculty: "Prof. Leela Menon", credits: 3 },
  { id: "sub-7", code: "IT401", name: "Machine Learning", department: "Information Tech", semester: 4, faculty: "Dr. Kabir Shah", credits: 4 },
  { id: "sub-8", code: "IT402", name: "Cloud Computing", department: "Information Tech", semester: 4, faculty: "Prof. Neha Gupta", credits: 3 },
]

export const classes: ClassGroup[] = [
  { id: "cls-1", name: "CSE - A", department: "Computer Science", semester: 3, year: "2nd Year", room: "Block A · 204", advisor: "Dr. Anita Rao", subjectIds: ["sub-1", "sub-2", "sub-3", "sub-4"] },
  { id: "cls-2", name: "CSE - B", department: "Computer Science", semester: 3, year: "2nd Year", room: "Block A · 206", advisor: "Prof. Vikram Sen", subjectIds: ["sub-1", "sub-2", "sub-3", "sub-4"] },
  { id: "cls-3", name: "ECE - A", department: "Electronics", semester: 2, year: "1st Year", room: "Block C · 101", advisor: "Dr. Sunil Kapoor", subjectIds: ["sub-5", "sub-6"] },
  { id: "cls-4", name: "IT - A", department: "Information Tech", semester: 4, year: "3rd Year", room: "Block B · 305", advisor: "Dr. Kabir Shah", subjectIds: ["sub-7", "sub-8"] },
]

const firstNames = [
  "Aarav", "Diya", "Ishaan", "Ananya", "Kabir", "Saanvi", "Vivaan", "Aisha",
  "Reyansh", "Myra", "Arjun", "Kiara", "Advait", "Riya", "Vihaan", "Anaya",
  "Krishna", "Navya", "Rohan", "Zara", "Aditya", "Sara", "Dhruv", "Ira",
  "Kartik", "Meher", "Nikhil", "Tara", "Om", "Pari", "Yash", "Nisha",
]
const lastNames = [
  "Sharma", "Verma", "Patel", "Reddy", "Nair", "Iyer", "Singh", "Gupta",
  "Mehta", "Rao", "Joshi", "Das", "Kapoor", "Menon", "Bose", "Chopra",
]

function seeded(n: number) {
  const x = Math.sin(n) * 10000
  return x - Math.floor(x)
}

function buildStudents(): Student[] {
  const perClass = [10, 8, 7, 7]
  const students: Student[] = []
  let idx = 0
  classes.forEach((cls, ci) => {
    for (let i = 0; i < perClass[ci]; i++) {
      const fn = firstNames[idx % firstNames.length]
      const ln = lastNames[(idx * 3) % lastNames.length]
      const rate = Math.round((62 + seeded(idx + 1) * 37) * 10) / 10
      students.push({
        id: `stu-${idx + 1}`,
        rollNo: `${cls.name.replace(/[^A-Z0-9]/g, "")}${String(i + 1).padStart(3, "0")}`,
        name: `${fn} ${ln}`,
        email: `${fn.toLowerCase()}.${ln.toLowerCase()}@college.edu`,
        phone: `+91 9${String(Math.floor(seeded(idx + 5) * 900000000) + 100000000)}`,
        department: cls.department,
        classId: cls.id,
        semester: cls.semester,
        faceRegistered: seeded(idx + 2) > 0.18,
        enrolledAt: `2024-0${(idx % 8) + 1}-1${idx % 9}`,
        parentPhone: `+91 8${String(Math.floor(seeded(idx + 9) * 900000000) + 100000000)}`,
        attendanceRate: rate,
      })
      idx++
    }
  })
  return students
}

export const students: Student[] = buildStudents()

function dateNDaysAgo(n: number) {
  const d = new Date("2026-09-09T00:00:00")
  d.setDate(d.getDate() - n)
  return d
}

export function isoDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

function buildAttendance(): AttendanceRecord[] {
  const records: AttendanceRecord[] = []
  let rid = 0
  for (let day = 0; day < 30; day++) {
    const d = dateNDaysAgo(day)
    const dow = d.getDay()
    if (dow === 0 || dow === 6) continue // skip weekends
    students.forEach((s, si) => {
      const cls = classes.find((c) => c.id === s.classId)!
      cls.subjectIds.forEach((subId, subi) => {
        const r = seeded(rid + 1)
        const base = s.attendanceRate / 100
        let status: AttendanceStatus = "present"
        if (r > base + 0.12) status = "absent"
        else if (r > base - 0.02) status = "late"
        const method: AttendanceMethod = seeded(rid + 3) > 0.14 ? "face" : "manual"
        records.push({
          id: `att-${rid++}`,
          studentId: s.id,
          subjectId: subId,
          classId: s.classId,
          date: isoDate(d),
          status,
          method,
          time: `0${8 + subi}:${String(Math.floor(seeded(rid) * 55) + 5).padStart(2, "0")} AM`,
          confidence: status === "absent" ? 0 : Math.round((88 + seeded(rid + 7) * 11) * 10) / 10,
        })
      })
    })
  }
  return records
}

export const attendanceRecords: AttendanceRecord[] = buildAttendance()

/* ---------- selectors ---------- */

export function getStudent(id: string) {
  return students.find((s) => s.id === id)
}
export function getClass(id: string) {
  return classes.find((c) => c.id === id)
}
export function getSubject(id: string) {
  return subjects.find((s) => s.id === id)
}
export function studentsInClass(classId: string) {
  return students.filter((s) => s.classId === classId)
}

export function overallStats() {
  const total = students.length
  const registered = students.filter((s) => s.faceRegistered).length
  const today = isoDate(dateNDaysAgo(0))
  const todays = attendanceRecords.filter((r) => r.date === today)
  const presentToday = new Set(
    todays.filter((r) => r.status !== "absent").map((r) => r.studentId),
  ).size
  const avgRate =
    Math.round(
      (students.reduce((a, s) => a + s.attendanceRate, 0) / total) * 10,
    ) / 10
  return {
    totalStudents: total,
    registeredFaces: registered,
    presentToday,
    absentToday: total - presentToday,
    avgAttendance: avgRate,
    totalClasses: classes.length,
    totalSubjects: subjects.length,
  }
}

export function attendanceTrend(days = 14) {
  const out: { date: string; label: string; present: number; absent: number; rate: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = dateNDaysAgo(i)
    const iso = isoDate(d)
    const dayRecords = attendanceRecords.filter((r) => r.date === iso)
    if (dayRecords.length === 0) continue
    const studentIds = new Set(dayRecords.map((r) => r.studentId))
    const present = new Set(
      dayRecords.filter((r) => r.status !== "absent").map((r) => r.studentId),
    ).size
    const total = studentIds.size
    out.push({
      date: iso,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      present,
      absent: total - present,
      rate: total ? Math.round((present / total) * 1000) / 10 : 0,
    })
  }
  return out
}

export function departmentBreakdown() {
  return departments.map((dep) => {
    const deptStudents = students.filter((s) => s.department === dep)
    const rate =
      deptStudents.length === 0
        ? 0
        : Math.round(
            (deptStudents.reduce((a, s) => a + s.attendanceRate, 0) /
              deptStudents.length) *
              10,
          ) / 10
    return { department: dep, students: deptStudents.length, rate }
  })
}

export function subjectBreakdown() {
  return subjects.map((sub) => {
    const recs = attendanceRecords.filter((r) => r.subjectId === sub.id)
    const present = recs.filter((r) => r.status !== "absent").length
    const rate = recs.length ? Math.round((present / recs.length) * 1000) / 10 : 0
    return { ...sub, rate, sessions: new Set(recs.map((r) => r.date)).size }
  })
}

export function statusDistribution() {
  const present = attendanceRecords.filter((r) => r.status === "present").length
  const late = attendanceRecords.filter((r) => r.status === "late").length
  const absent = attendanceRecords.filter((r) => r.status === "absent").length
  return [
    { name: "Present", key: "present", value: present },
    { name: "Late", key: "late", value: late },
    { name: "Absent", key: "absent", value: absent },
  ]
}

export function studentAttendance(studentId: string) {
  return attendanceRecords
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
}

export function recentActivity(limit = 8) {
  const today = isoDate(dateNDaysAgo(0))
  const yest = isoDate(dateNDaysAgo(1))
  return attendanceRecords
    .filter((r) => (r.date === today || r.date === yest) && r.method === "face")
    .slice(0, limit)
    .map((r) => ({
      ...r,
      student: getStudent(r.studentId)!,
      subject: getSubject(r.subjectId)!,
    }))
}
