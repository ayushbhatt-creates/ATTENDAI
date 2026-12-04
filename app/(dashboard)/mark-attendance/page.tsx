import { PageHeader } from "@/components/page-header"
import { AttendanceConsole } from "@/components/mark-attendance/attendance-console"

export default function MarkAttendancePage() {
  return (
    <>
      <PageHeader
        title="Mark Attendance"
        description="Select a class and session, then use face recognition to mark students present. Manual overrides are available for any student."
      />
      <AttendanceConsole />
    </>
  )
}
