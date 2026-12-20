'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function SearchPage() {
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [lessons, setLessons] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [announcements, setAnnouncements] = useState<any[]>([])
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      Promise.all([
        supabase.from('lessons').select('*'),
        supabase.from('documents').select('*'),
        supabase.from('announcements').select('*'),
      ]).then(([l, d, a]) => {
        setLessons(l.data ?? [])
        setDocuments(d.data ?? [])
        setAnnouncements(a.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  const q = query.trim().toLowerCase()
  const foundLessons = q
    ? lessons.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          (l.content ?? '').toLowerCase().includes(q)
      )
    : []
  const foundDocs = q
    ? documents.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          (d.description ?? '').toLowerCase().includes(q)
      )
    : []
  const foundAnn = q
    ? announcements.filter(
        (a) =>
          a.title.toLowerCase().includes(q) || a.text.toLowerCase().includes(q)
      )
    : []

  const nothing = q && foundLessons.length === 0 && foundDocs.length === 0 && foundAnn.length === 0

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
          <h1 className="text-lg font-bold">Поиск</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4">
        <input
          type="text"
          placeholder="Поиск по приложению..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="border border-slate-300 p-2.5 w-full rounded-xl mb-4 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoFocus
        />

        {q && foundLessons.length > 0 && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-500 mb-2">Темы</h2>
            <div className="space-y-2">
              {foundLessons.map((l) => (
                <div key={l.id} className="bg-white rounded-xl border border-slate-200 p-3">
                  <div className="font-medium text-slate-900">{l.title}</div>
                  <div className="text-sm text-slate-600 line-clamp-2">{l.content}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {q && foundDocs.length > 0 && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-500 mb-2">Документы</h2>
            <div className="space-y-2">
              {foundDocs.map((d) => (
                <a key={d.id} href={d.file_url} target="_blank" rel="noopener noreferrer" className="block bg-white rounded-xl border border-slate-200 p-3">
                  <div className="font-medium text-slate-900">{d.title}</div>
                  {d.description && <div className="text-sm text-slate-600">{d.description}</div>}
                </a>
              ))}
            </div>
          </div>
        )}

        {q && foundAnn.length > 0 && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-500 mb-2">Объявления</h2>
            <div className="space-y-2">
              {foundAnn.map((a) => (
                <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-3">
                  <div className="font-medium text-slate-900">{a.title}</div>
                  <div className="text-sm text-slate-600">{a.text}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {nothing && <p className="text-slate-500 text-center">Ничего не найдено</p>}
      </div>
    </main>
  )
}
