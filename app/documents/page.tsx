'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function DocumentsPage() {
  const [loading, setLoading] = useState(true)
  const [documents, setDocuments] = useState<any[]>([])
  const [query, setQuery] = useState('')
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false })
        .then(({ data: docs }) => {
          setDocuments(docs ?? [])
          setLoading(false)
        })
    })
  }, [router])

  if (loading) return <LoadingScreen />

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto relative flex items-center justify-center h-7">
          <a
            href="/"
            className="absolute left-0 flex items-center text-slate-300 hover:text-white transition"
            title="На главную"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </a>
          <h1 className="text-lg font-bold">Документы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </span>
          <input
            type="text"
            placeholder="Поиск по документам..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border border-slate-300 p-2.5 pl-10 w-full rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {documents
          .filter((d) => {
            const q = query.trim().toLowerCase()
            if (!q) return true
            return (
              (d.title ?? '').toLowerCase().includes(q) ||
              (d.description ?? '').toLowerCase().includes(q)
            )
          })
          .map((d) => {
          const isPdf = d.file_url.toLowerCase().endsWith('.pdf')
          return (
            <a
              key={d.id}
              href={d.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E7F6EC] flex items-center justify-center shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-slate-900">{d.title}</h2>
                  {d.description && (
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">{d.description}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    Обновлено {new Date(d.created_at).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-300 shrink-0 mt-1"><path d="m9 18 6-6-6-6"/></svg>
              </div>
            </a>
          )
        })}
        {documents.length === 0 && (
          <p className="text-slate-500 text-center">Документов пока нет</p>
        )}
      </div>
    </main>
  )
}
