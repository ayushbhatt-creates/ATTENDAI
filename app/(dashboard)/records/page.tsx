import { PageHeader } from "@/components/page-header"
import { RecordsView } from "@/components/records/records-view"

export default function RecordsPage() {
  return (
    <>
      <PageHeader
        title="Attendance Records"
        description="Browse, filter and export every attendance entry across classes and subjects."
      />
      <RecordsView />
    </>
  )
}
