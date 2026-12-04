import { PageHeader } from "@/components/page-header"
import { StudentsView } from "@/components/students/students-view"

export default function StudentsPage() {
  return (
    <>
      <PageHeader
        title="Students"
        description="Manage student enrollment, face registration status and attendance rates."
      />
      <StudentsView />
    </>
  )
}
