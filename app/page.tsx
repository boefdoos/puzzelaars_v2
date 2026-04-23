'use client'

import { useEffect, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { PuzzelEvent } from '@/lib/types'
import Link from 'next/link'
import Image from 'next/image'

export default function PortalPage() {
  const [events, setEvents] = useState<PuzzelEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadEvents() {
      const snap = await getDocs(collection(db, 'events'))
      const data = snap.docs
        .map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as PuzzelEvent))
        .filter(e => e.status !== 'archived')
        .sort((a, b) => {
          const order = { open: 0, upcoming: 1, closed: 2, archived: 3 }
          return (order[a.status] ?? 9) - (order[b.status] ?? 9)
        })
      setEvents(data)
      setLoading(false)
    }
    loadEvents()
  }, [])

  const statusBadge: Record<string, { label: string; className: string }> = {
    open:     { label: '🟢 Open voor inschrijving', className: 'text-green-700 bg-green-50' },
    upcoming: { label: '🔵 Binnenkort',             className: 'text-blue-700 bg-blue-50' },
    closed:   { label: '🔴 Gesloten',               className: 'text-red-700 bg-red-50' },
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-sm p-8 mb-8 text-center">
        <Image
          src="/depuzzel_logo_groen.png"
          alt="De Puzzel"
          width={200}
          height={80}
          className="mx-auto mb-6 object-contain"
          priority
        />
        <h1 className="font-poppins text-3xl font-bold text-green-700 mb-2">
          Vrijwilligersplanning
        </h1>
        <p className="text-gray-500">
          Kies een evenement waarvoor je je wil inschrijven als vrijwilliger.
        </p>
      </div>

      {/* Events grid */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">⏳</div>
          <p>Evenementen laden…</p>
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl shadow-sm">
          <div className="text-5xl mb-4">📋</div>
          <p className="text-lg font-medium">Geen actieve evenementen</p>
          <p className="text-sm mt-1">Er zijn momenteel geen evenementen gepland.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map(evt => {
            const badge = statusBadge[evt.status]
            const isOpen = evt.status === 'open'
            const gradient = evt.gradient || 'linear-gradient(135deg, #16a34a, #22c55e)'

            return (
              <div
                key={evt.id}
                className={`bg-white rounded-2xl shadow-sm overflow-hidden border-2 transition-all duration-200 ${
                  isOpen
                    ? 'border-green-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer'
                    : 'border-gray-100 opacity-70'
                }`}
              >
                {/* Kleur-header */}
                <div
                  className="p-6 text-center text-white"
                  style={{ background: gradient }}
                >
                  <div className="text-4xl mb-2">{evt.icon || '📋'}</div>
                  <h2 className="font-poppins text-xl font-bold">{evt.name}</h2>
                  {evt.startDate && (
                    <p className="text-white/80 text-sm mt-1">
                      📅 {formatDateRange(evt.startDate, evt.endDate)}
                    </p>
                  )}
                </div>

                <div className="p-5">
                  {evt.description && (
                    <p className="text-gray-500 text-sm mb-4 line-clamp-2">{evt.description}</p>
                  )}

                  {badge && (
                    <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mb-4 ${badge.className}`}>
                      {badge.label}
                    </span>
                  )}

                  {isOpen ? (
                    <Link
                      href={`/${evt.id}`}
                      className="block w-full text-center text-white font-semibold py-2.5 rounded-xl text-sm transition-opacity hover:opacity-90"
                      style={{ background: gradient }}
                    >
                      Inschrijven →
                    </Link>
                  ) : (
                    <div className="w-full text-center text-gray-400 font-medium py-2.5 rounded-xl text-sm bg-gray-50">
                      Niet beschikbaar
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Admin link */}
      <div className="text-center mt-12">
        <Link
          href="/admin"
          className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          🔧 Beheerpaneel
        </Link>
      </div>
    </div>
  )
}

function formatDateRange(start: string, end?: string) {
  const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('nl-NL', {
    day: 'numeric', month: 'long', year: 'numeric'
  })
  if (!end || end === start) return fmt(start)
  return `${fmt(start)} – ${fmt(end)}`
}
