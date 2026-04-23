'use client'

import { useEffect, useState } from 'react'
import { collection, getDocs, query, where, addDoc, updateDoc, doc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { PuzzelEvent, PuzzelFunction, TimeSlot, Booking } from '@/lib/types'
import Link from 'next/link'
import Image from 'next/image'

const SLOT_COLORS = [
  { border: 'border-green-400', bg: 'bg-green-50', text: 'text-green-700', badge: 'bg-green-600' },
  { border: 'border-red-400', bg: 'bg-red-50', text: 'text-red-700', badge: 'bg-red-600' },
  { border: 'border-violet-400', bg: 'bg-violet-50', text: 'text-violet-700', badge: 'bg-violet-600' },
  { border: 'border-orange-400', bg: 'bg-orange-50', text: 'text-orange-700', badge: 'bg-orange-600' },
  { border: 'border-cyan-400', bg: 'bg-cyan-50', text: 'text-cyan-700', badge: 'bg-cyan-600' },
  { border: 'border-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', badge: 'bg-emerald-600' },
  { border: 'border-pink-400', bg: 'bg-pink-50', text: 'text-pink-700', badge: 'bg-pink-600' },
  { border: 'border-blue-400', bg: 'bg-blue-50', text: 'text-blue-700', badge: 'bg-blue-600' },
]

export default function EventPageClient({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<PuzzelEvent | null>(null)
  const [functions, setFunctions] = useState<PuzzelFunction[]>([])
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [filterFn, setFilterFn] = useState('all')

  useEffect(() => {
    async function load() {
      const evSnap = await getDocs(collection(db, 'events'))
      const evDoc = evSnap.docs.find(d => (d.data().id || d.id) === eventId)
      if (evDoc) setEvent({ firebaseId: evDoc.id, id: evDoc.data().id || evDoc.id, ...evDoc.data() } as PuzzelEvent)

      const [fnSnap, slotSnap, bookSnap] = await Promise.all([
        getDocs(query(collection(db, 'functions'), where('eventId', '==', eventId))),
        getDocs(query(collection(db, 'timeSlots'), where('eventId', '==', eventId))),
        getDocs(query(collection(db, 'bookings'), where('eventId', '==', eventId))),
      ])
      setFunctions(fnSnap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as PuzzelFunction)))
      setSlots(slotSnap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as TimeSlot)))
      setBookings(bookSnap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as Booking)))
      setLoading(false)
    }
    load()
  }, [eventId])

  async function handleBook(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedSlot) return
    setSubmitting(true)
    await addDoc(collection(db, 'bookings'), {
      ...form, eventId, slotId: selectedSlot.id, functionId: selectedSlot.functionId,
      date: selectedSlot.date, startTime: selectedSlot.startTime, endTime: selectedSlot.endTime,
      bookingDate: new Date().toISOString(),
    })
    const slotDoc = slots.find(s => s.id === selectedSlot.id)
    if (slotDoc?.firebaseId) {
      await updateDoc(doc(db, 'timeSlots', slotDoc.firebaseId), { booked: (slotDoc.booked || 0) + 1 })
    }
    setSlots(prev => prev.map(s => s.id === selectedSlot.id ? { ...s, booked: (s.booked || 0) + 1 } : s))
    setSuccess(true)
    setSubmitting(false)
    setSelectedSlot(null)
    setForm({ name: '', email: '', phone: '' })
  }

  const slotsByDate: Record<string, TimeSlot[]> = {}
  const filteredSlots = filterFn === 'all' ? slots : slots.filter(s => s.functionId === filterFn)
  filteredSlots.forEach(s => {
    if (!slotsByDate[s.date]) slotsByDate[s.date] = []
    slotsByDate[s.date].push(s)
  })

  const gradient = event?.gradient || 'linear-gradient(135deg, #16a34a, #22c55e)'

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="p-5 flex items-center justify-between">
          <Link href="/" className="text-sm text-gray-400 hover:text-gray-600">← Alle evenementen</Link>
          <Image src="/depuzzel_logo_groen.png" alt="De Puzzel" width={100} height={40} className="object-contain" />
        </div>
        {event && (
          <div className="px-6 pb-6 pt-2">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl text-white"
                style={{ background: gradient }}>
                {event.icon || '📋'}
              </div>
              <div>
                <h1 className="font-poppins text-2xl font-bold text-gray-800">{event.name}</h1>
                {event.startDate && (
                  <p className="text-gray-500 text-sm mt-0.5">📅 {formatDateRange(event.startDate, event.endDate)}</p>
                )}
              </div>
            </div>
            {event.description && <p className="text-gray-500 mt-3 text-sm">{event.description}</p>}
          </div>
        )}
      </div>

      {success && (
        <div className="bg-green-600 text-white rounded-2xl p-4 mb-6 flex items-center justify-between">
          <span>🎉 Je bent succesvol ingeschreven!</span>
          <button onClick={() => setSuccess(false)} className="ml-4 opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-gray-400">⏳ Planning laden…</div>
      ) : (
        <>
          {functions.length > 1 && (
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Filter op functie:</label>
              <select value={filterFn} onChange={e => setFilterFn(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-500">
                <option value="all">Alle functies</option>
                {functions.map(fn => <option key={fn.id} value={fn.id}>{fn.name}</option>)}
              </select>
            </div>
          )}

          {Object.keys(slotsByDate).sort().map(date => (
            <div key={date} className="mb-6">
              <h2 className="font-poppins font-bold text-gray-700 mb-3">📅 {formatDate(date)}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {slotsByDate[date].sort((a, b) => a.startTime.localeCompare(b.startTime)).map(slot => {
                  const fn = functions.find(f => f.id === slot.functionId)
                  const fnIdx = functions.findIndex(f => f.id === slot.functionId)
                  const color = SLOT_COLORS[fnIdx % SLOT_COLORS.length]
                  const available = slot.capacity - (slot.booked || 0)
                  const isFull = available <= 0
                  return (
                    <button key={slot.id} disabled={isFull} onClick={() => !isFull && setSelectedSlot(slot)}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        isFull ? 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                               : `${color.border} ${color.bg} hover:shadow-md hover:-translate-y-0.5 cursor-pointer`
                      }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <div className={`font-poppins font-bold text-sm ${isFull ? 'text-gray-400' : color.text}`}>
                            {fn?.name || 'Onbekende functie'}
                          </div>
                          <div className="text-gray-600 text-sm mt-0.5 font-medium">
                            🕐 {slot.startTime} – {slot.endTime}
                          </div>
                        </div>
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                          isFull ? 'bg-gray-200 text-gray-500' : `${color.badge} text-white`}`}>
                          {isFull ? 'Vol' : `${available} vrij`}
                        </span>
                      </div>
                      {fn?.description && <p className="text-gray-500 text-xs mt-2 line-clamp-1">{fn.description}</p>}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {Object.keys(slotsByDate).length === 0 && (
            <div className="text-center py-16 text-gray-400 bg-white rounded-2xl shadow-sm">
              <div className="text-4xl mb-3">📭</div>
              <p>Nog geen tijdsloten beschikbaar.</p>
            </div>
          )}
        </>
      )}

      {selectedSlot && (
        <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="font-poppins text-lg font-bold mb-1">Inschrijven</h3>
            <div className="bg-green-50 rounded-xl p-3 mb-5 text-sm text-green-800">
              <strong>{functions.find(f => f.id === selectedSlot.functionId)?.name}</strong>
              {' — '}{formatDate(selectedSlot.date)}, {selectedSlot.startTime}–{selectedSlot.endTime}
            </div>
            <form onSubmit={handleBook} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Naam *</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-500"
                  placeholder="Jouw volledige naam" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">E-mailadres *</label>
                <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-500"
                  placeholder="jouw@email.be" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Telefoon (optioneel)</label>
                <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-500"
                  placeholder="0470 12 34 56" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={submitting}
                  className="flex-1 bg-green-600 text-white font-semibold py-3 rounded-xl text-sm hover:bg-green-700 disabled:opacity-60">
                  {submitting ? 'Bezig…' : '✅ Bevestigen'}
                </button>
                <button type="button" onClick={() => setSelectedSlot(null)}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3 rounded-xl text-sm hover:bg-gray-50">
                  Annuleren
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })
}
function formatDateRange(start: string, end?: string) {
  const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })
  if (!end || end === start) return fmt(start)
  return `${fmt(start)} – ${fmt(end)}`
}
