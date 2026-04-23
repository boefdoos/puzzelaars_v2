import AdminEventClient from './client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function AdminEventPage({ params }: any) {
  const { eventId } = await params
  return <AdminEventClient eventId={eventId} />
}
