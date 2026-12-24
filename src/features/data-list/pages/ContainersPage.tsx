import CollectionPage from './CollectionPage'

export default function ContainersPage() {
  return (
    <CollectionPage
      title="الحاويات"
      subtitle="عرض ومتابعة الحاويات المسجلة بالميناء"
      endpoint="/api/containers"
      rowKey="containerId"
      addLabel="إضافة حاوية جديدة"
    />
  )
}
