import CollectionPage from './CollectionPage'

export default function VesselsPage() {
  return (
    <CollectionPage
      title="السفن"
      subtitle="عرض ومتابعة السفن المسجلة بالميناء"
      endpoint="/api/vessels"
      rowKey="vesselId"
      addLabel="إضافة سفينة جديدة"
    />
  )
}
