'use client'

import { useEffect, useState } from 'react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore'
import { db, auth } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import type { PuzzelEvent, EventStatus } from '@/lib/types'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const STATUS_LABELS: Record<EventStatus, string> = {
  open: '🟢 Open',
  upcoming: '🔵 Binnenkort',
  closed: '🔴 Gesloten',
  archived: '⚫ Gearchiveerd',
}

const STATUS_COLORS: Record<EventStatus, string> = {
  open: 'text-green-700 bg-green-50',
  upcoming: 'text-blue-700 bg-blue-50',
  closed: 'text-red-700 bg-red-50',
  archived: 'text-gray-500 bg-gray-100',
}

const EMPTY_FORM = {
  name: '', description: '', icon: '🎃', color: '#16a34a',
  startDate: '', endDate: '', status: 'upcoming' as EventStatus, evaluationOpenDate: '',
}

export default function EvenementenPage() {
  const [events, setEvents] = useState<PuzzelEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PuzzelEvent | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const router = useRouter()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (!user) router.push('/admin')
      else loadEvents()
    })
    return unsub
  }, [router])

  async function loadEvents() {
    const snap = await getDocs(collection(db, 'events'))
    setEvents(snap.docs.map(d => ({ firebaseId: d.id, id: d.data().id || d.id, ...d.data() } as PuzzelEvent)))
    setLoading(false)
  }

  function openNew() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  function openEdit(evt: PuzzelEvent) {
    setEditing(evt)
    setForm({
      name: evt.name, description: evt.description || '',
      icon: evt.icon || '🎃', color: evt.color || '#16a34a',
      startDate: evt.startDate || '', endDate: evt.endDate || '',
      status: evt.status, evaluationOpenDate: evt.evaluationOpenDate || '',
    })
    setShowForm(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const data = {
      ...form,
      gradient: `linear-gradient(135deg, ${form.color}, ${form.color}cc)`,
      endDate: form.endDate || form.startDate,
    }
    if (editing) {
      await updateDoc(doc(db, 'events', editing.firebaseId), data)
    } else {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
      await addDoc(collection(db, 'events'), { ...data, id })
    }
    setShowForm(false)
    loadEvents()
  }

  async function handleDelete(evt: PuzzelEvent) {
    if (!confirm(`Evenement "${evt.name}" verwijderen?`)) return
    await deleteDoc(doc(db, 'events', evt.firebaseId))
    loadEvents()
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Nav */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link href="/" className="text-sm text-gray-400 hover:text-gray-600">← Naar portaal</Link>
          <h1 className="font-poppins text-2xl font-bold text-gray-800 mt-1">📋 Evenementen</h1>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/evenementen" className="text-sm font-semibold text-white bg-green-600 px-4 py-2 rounded-xl">
            Evenementen
          </Link>
          <button
            onClick={() => { auth.signOut(); router.push('/admin') }}
            className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2 rounded-xl border border-gray-200"
          >
            Uitloggen
          </button>
        </div>
      </div>

      {/* Evenementen lijst */}
      <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-poppins font-bold text-gray-700">
            {events.length} evenement{events.length !== 1 ? 'en' : ''}
          </h2>
          <button
            onClick={openNew}
            className="bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-green-700 transition-colors"
          >
            + Nieuw evenement
          </button>
        </div>

        {loading ? (
          <p className="text-gray-400 py-8 text-center">Laden…</p>
        ) : events.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-3">📋</div>
            <p>Nog geen evenementen. Maak er een aan!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map(evt => (
              <div key={evt.id} className="border border-gray-100 rounded-xl overflow-hidden">
                <div
                  className="p-4 flex items-center gap-3 text-white"
                  style={{ background: evt.gradient || `linear-gradient(135deg, ${evt.color || '#16a34a'}, ${evt.color || '#22c55e'}cc)` }}
                >
                  <span className="text-2xl">{evt.icon || '📋'}</span>
                  <div>
                    <div className="font-poppins font-bold">{evt.name}</div>
                    <div className="text-white/75 text-xs">{evt.startDate || 'Geen datum'}</div>
                  </div>
                </div>
                <div className="p-4">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[evt.status]}`}>
                    {STATUS_LABELS[evt.status]}
                  </span>
                  <p className="text-gray-500 text-sm mt-2 line-clamp-1">{evt.description || '—'}</p>
                  <div className="flex gap-2 mt-4">
                    <Link
                      href={`/admin/${evt.id}`}
                      className="flex-1 text-center text-sm font-semibold text-white bg-green-600 py-2 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      🔧 Beheren
                    </Link>
                    <button
                      onClick={() => openEdit(evt)}
                      className="px-3 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(evt)}
                      className="px-3 py-2 text-sm border border-red-100 text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h3 className="font-poppins text-lg font-bold mb-5">
              {editing ? 'Evenement bewerken' : 'Nieuw evenement'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Naam *</label>
                  <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500"
                    placeholder="bv. Halloween 2026" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Beschrijving</label>
                  <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500"
                    placeholder="Korte beschrijving" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Icoon</label>
                  <input value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500 text-xl"
                    placeholder="🎃" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Kleur</label>
                  <input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                    className="w-full h-10 px-2 border-2 border-gray-200 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Startdatum</label>
                  <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Einddatum</label>
                  <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as EventStatus }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500">
                    <option value="upcoming">🔵 Binnenkort</option>
                    <option value="open">🟢 Open</option>
                    <option value="closed">🔴 Gesloten</option>
                    <option value="archived">⚫ Gearchiveerd</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Evaluatie open vanaf</label>
                  <input type="date" value={form.evaluationOpenDate} onChange={e => setForm(f => ({ ...f, evaluationOpenDate: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-green-500" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-green-600 text-white font-semibold py-2.5 rounded-xl text-sm hover:bg-green-700">
                  ✅ Opslaan
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold py-2.5 rounded-xl text-sm hover:bg-gray-50">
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
