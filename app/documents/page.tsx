'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function DocumentsPage() {
  const [loading, setLoading] = useState(true)
  const [documents, setDocuments] = useState<any[]>([])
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

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
          <h1 className="text-lg font-bold">Документы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {documents.map((d) => {
          const isPdf = d.file_url.toLowerCase().endsWith('.pdf')
          return (
            <div key={d.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
              <div className="flex items-start gap-3">
                <div className="text-3xl shrink-0">{isPdf ? '📕' : '📄'}</div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-slate-900">{d.title}</h2>
                  {d.description && (
                    <p className="text-sm text-slate-500 mt-1">{d.description}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(d.created_at).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <a
                href={d.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-3 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
              >
                {isPdf ? 'Открыть PDF' : 'Открыть'}
              </a>
            </div>
          )
        })}
        {documents.length === 0 && (
          <p className="text-slate-500 text-center">Документов пока нет</p>
        )}
      </div>
    </main>
  )
}
