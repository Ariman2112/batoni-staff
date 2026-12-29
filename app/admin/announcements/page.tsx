'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminAnnouncementsPage() {
  const [loading, setLoading] = useState(true)
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [readsCount, setReadsCount] = useState<Record<number, number>>({})
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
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
          loadData()
          setLoading(false)
        })
    })
  }, [router])

  async function loadData() {
    const [a, r] = await Promise.all([
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('announcement_reads').select('announcement_id'),
    ])
    setAnnouncements(a.data ?? [])
    const counts: Record<number, number> = {}
    ;(r.data ?? []).forEach((row: any) => {
      counts[row.announcement_id] = (counts[row.announcement_id] ?? 0) + 1
    })
    setReadsCount(counts)
  }

  function startEdit(a: any) {
    setMessage('')
    setEditingId(a.id)
    setTitle(a.title)
    setText(a.text)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setMessage('')
    setEditingId(null)
    setTitle('')
    setText('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editingId) {
      const { error } = await supabase
        .from('announcements')
        .update({ title, text })
        .eq('id', editingId)
      if (error) {
        setMessage('Ошибка: ' + error.message)
      } else {
        setMessage('Объявление обновлено!')
        cancelEdit()
        loadData()
      }
    } else {
      const { error } = await supabase
        .from('announcements')
        .insert({ title, text })
      if (error) {
        setMessage('Ошибка: ' + error.message)
      } else {
        setMessage('Объявление добавлено!')
        await fetch('/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Новое объявление', body: title, url: '/announcements' }),
        }).catch(() => {})
        cancelEdit()
        loadData()
      }
    }
  }

  async function handleDelete(a: any) {
    if (!confirm('Удалить объявление "' + a.title + '"?')) return
    const { error } = await supabase.from('announcements').delete().eq('id', a.id)
    if (error) {
      setMessage('Ошибка удаления: ' + error.message)
    } else {
      setMessage('Объявление удалено')
      loadData()
    }
  }

  if (loading) return <LoadingScreen />

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
            <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto relative flex items-center justify-center h-7">
          <a
            href="/admin"
            className="absolute left-0 flex items-center text-slate-300 hover:text-white transition"
            title="В админку"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </a>
          <h1 className="text-lg font-bold">Объявления</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">
            {editingId ? 'Редактировать объявление' : 'Новое объявление'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              placeholder="Заголовок"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setMessage('') }}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Текст объявления"
              value={text}
              onChange={(e) => { setText(e.target.value); setMessage('') }}
              className="border border-slate-300 p-2 w-full rounded-lg h-32"
              required
            />
            <div className="flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editingId ? 'Сохранить' : 'Добавить объявление'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="border border-slate-300 px-4 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
                >
                  Отмена
                </button>
              )}
            </div>
          </form>
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Опубликованные</h2>
          <div className="space-y-2">
            {announcements.map((a) => (
              <div key={a.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-900">{a.title}</div>
                    <div className="text-xs text-slate-500">
                      Ознакомились: {readsCount[a.id] ?? 0}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 ml-2">
                    <button
                      onClick={() => startEdit(a)}
                      className="text-blue-600 text-xs hover:underline"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(a)}
                      className="text-red-600 text-xs hover:underline"
                    >
                      Удалить
                    </button>
                  </div>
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
