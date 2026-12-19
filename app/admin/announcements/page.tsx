'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminAnnouncementsPage() {
  const [loading, setLoading] = useState(true)
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [readsCount, setReadsCount] = useState<Record<number, number>>({})
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      supabase
        .from('profiles')
        .select('role')
        .eq('id', data.session.user.id)
        .single()
        .then(({ data: profile }) => {
          if (profile?.role !== 'admin') {
            router.replace('/')
            return
          }
          Promise.all([
            supabase.from('announcements').select('*').order('created_at', { ascending: false }),
            supabase.from('announcement_reads').select('announcement_id'),
          ]).then(([a, r]) => {
            setAnnouncements(a.data ?? [])
            const counts: Record<number, number> = {}
            ;(r.data ?? []).forEach((row: any) => {
              counts[row.announcement_id] = (counts[row.announcement_id] ?? 0) + 1
            })
            setReadsCount(counts)
            setLoading(false)
          })
        })
    })
  }, [router])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase
      .from('announcements')
      .insert({ title, text })
    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Объявление добавлено!')
      setTitle('')
      setText('')
      const { data } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
      setAnnouncements(data ?? [])
    }
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/admin" className="text-sm text-slate-300">← В админку</a>
          <h1 className="text-lg font-bold">Объявления</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новое объявление</h2>
          <form onSubmit={handleAdd} className="space-y-3">
            <input
              type="text"
              placeholder="Заголовок"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Текст объявления"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg h-32"
              required
            />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Добавить объявление
            </button>
          </form>
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Опубликованные</h2>
          <div className="space-y-2">
            {announcements.map((a) => (
              <div key={a.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="font-medium text-slate-900">{a.title}</div>
                <div className="text-xs text-slate-500">
                  Ознакомились: {readsCount[a.id] ?? 0}
                </div>
              </div>
            ))}
            {announcements.length === 0 && <p className="text-slate-500 text-sm">Объявлений пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
