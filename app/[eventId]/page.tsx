import EventPageClient from './client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function EventPage({ params }: any) {
  const { eventId } = await params
  return <EventPageClient eventId={eventId} />
}
