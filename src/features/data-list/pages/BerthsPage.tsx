import CollectionPage from './CollectionPage'

export default function BerthsPage() {
  return (
    <CollectionPage
      title="الأرصفة"
      subtitle="عرض ومتابعة الأرصفة المسجلة بالميناء"
      endpoint="/api/berths"
      rowKey="berthId"
      addLabel="إضافة رصيف جديد"
    />
  )
}
