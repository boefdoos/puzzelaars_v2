'use client'

import { useEffect, useState } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db, auth } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import type { PuzzelEvent, PuzzelFunction, TimeSlot, Booking } from '@/lib/types'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminEventClient({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<PuzzelEvent | null>(null)
  const [stats, setStats] = useState({ functions: 0, slots: 0, bookings: 0, capacity: 0 })
  const [bookings, setBookings] = useState<Booking[]>([])
  const [functions, setFunctions] = useState<PuzzelFunction[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (!user) router.push('/admin')
      else load()
    })
    return unsub
  }, [eventId, router])

  async function load() {
    const evSnap = await getDocs(collection(db, 'events'))
    const evDoc = evSnap.docs.find(d => (d.data().id || d.id) === eventId)
    if (evDoc) setEvent({ firebaseId: evDoc.id, id: evDoc.data().id || evDoc.id, ...evDoc.data() } as PuzzelEvent)

    const [fnSnap, slotSnap, bookSnap] = await Promise.all([
      getDocs(query(collection(db, 'functions'), where('eventId', '==', eventId))),
      getDocs(query(collection(db, 'timeSlots'), where('eventId', '==', eventId))),
      getDocs(query(collection(db, 'bookings'), where('eventId', '==', eventId))),
    ])
    const fns = fnSnap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as PuzzelFunction))
    const sls = slotSnap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as TimeSlot))
    const bks = bookSnap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as Booking))

    setFunctions(fns)
    setBookings(bks)
    setStats({
      functions: fns.length,
      slots: sls.length,
      bookings: bks.length,
      capacity: sls.reduce((s, sl) => s + (sl.capacity || 0), 0),
    })
    setLoading(false)
  }

  const fillRate = stats.capacity > 0 ? Math.round((stats.bookings / stats.capacity) * 100) : 0

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <Link href="/admin/evenementen" className="text-sm text-gray-400 hover:text-gray-600">← Evenementen</Link>
          <h1 className="font-poppins text-2xl font-bold text-gray-800 mt-1">
            {event ? `${event.icon || '📋'} ${event.name}` : 'Laden…'}
          </h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/${eventId}`} target="_blank"
            className="text-sm px-4 py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50">
            👁️ Bekijk pagina
          </Link>
          <button onClick={() => { auth.signOut(); router.push('/admin') }}
            className="text-sm px-4 py-2 border border-gray-200 rounded-xl text-gray-500 hover:bg-gray-50">
            Uitloggen
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Functies', value: stats.functions, icon: '🎯' },
          { label: 'Tijdsloten', value: stats.slots, icon: '⏰' },
          { label: 'Boekingen', value: stats.bookings, icon: '👥' },
          { label: 'Bezetting', value: `${fillRate}%`, icon: '📊' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl shadow-sm p-5 text-center">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="font-poppins text-3xl font-bold text-gray-800">{s.value}</div>
            <div className="text-gray-400 text-sm mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        {[
          { href: `/admin/${eventId}/functies`, icon: '🎯', title: 'Functies', desc: 'Beheer functies' },
          { href: `/admin/${eventId}/tijdsloten`, icon: '⏰', title: 'Tijdsloten', desc: 'Plan tijdsloten' },
          { href: `/admin/${eventId}/boekingen`, icon: '👥', title: 'Boekingen', desc: 'Bekijk inschrijvingen' },
        ].map(s => (
          <Link key={s.href} href={s.href}
            className="bg-white rounded-2xl shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all block">
            <div className="text-3xl mb-2">{s.icon}</div>
            <div className="font-poppins font-bold text-gray-800">{s.title}</div>
            <div className="text-gray-400 text-sm mt-1">{s.desc}</div>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <h2 className="font-poppins font-bold text-gray-700 mb-4">Laatste boekingen</h2>
        {loading ? (
          <p className="text-gray-400 text-sm py-4">Laden…</p>
        ) : bookings.length === 0 ? (
          <p className="text-gray-400 text-sm py-4 text-center">Nog geen boekingen.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left pb-3 text-gray-500 font-semibold">Naam</th>
                  <th className="text-left pb-3 text-gray-500 font-semibold">Functie</th>
                  <th className="text-left pb-3 text-gray-500 font-semibold">Datum</th>
                  <th className="text-left pb-3 text-gray-500 font-semibold">Tijd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {bookings.slice(-10).reverse().map(b => {
                  const fn = functions.find(f => f.id === b.functionId)
                  return (
                    <tr key={b.id} className="hover:bg-gray-50">
                      <td className="py-2.5 font-medium text-gray-800">{b.name}</td>
                      <td className="py-2.5 text-gray-600">{fn?.name || '—'}</td>
                      <td className="py-2.5 text-gray-500">{b.date}</td>
                      <td className="py-2.5 text-gray-500">{b.startTime}–{b.endTime}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
