'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function Home() {
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState('')
  const [userId, setUserId] = useState('')
  const [lessons, setLessons] = useState<any[]>([])
  const [progress, setProgress] = useState<any[]>([])
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [reads, setReads] = useState<any[]>([])
  const [query, setQuery] = useState('')
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setUserId(data.session.user.id)
      Promise.all([
        supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
        supabase.from('lesson_progress').select('*').eq('user_id', data.session.user.id),
        supabase.from('profiles').select('role').eq('id', data.session.user.id).single(),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }),
        supabase.from('announcement_reads').select('*').eq('user_id', data.session.user.id),
      ]).then(([l, p, profile, a, r]) => {
        setLessons(l.data ?? [])
        setProgress(p.data ?? [])
        setRole(profile.data?.role ?? '')
        setAnnouncements(a.data ?? [])
        setReads(r.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  async function markRead(announcementId: number) {
    const { error } = await supabase
      .from('announcement_reads')
      .insert({ announcement_id: announcementId, user_id: userId })
    if (!error) {
      const { data } = await supabase
        .from('announcement_reads')
        .select('*')
        .eq('user_id', userId)
      setReads(data ?? [])
    }
  }

  function isRead(announcementId: number) {
    return reads.some((r) => r.announcement_id === announcementId)
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  const q = query.trim().toLowerCase()
  const filteredLessons = q
    ? lessons.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          (l.content ?? '').toLowerCase().includes(q)
      )
    : lessons

  const totalLessons = lessons.length
  const completedCount = progress.length
  const unreadAnnouncements = announcements.filter((a) => !isRead(a.id))

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Batoni Staff</h1>
            <p className="text-xs text-slate-400">База знаний для сотрудников</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/profile"
              className="border border-slate-600 px-3 py-1.5 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
            >
              Профиль
            </a>
            <button
              onClick={handleLogout}
              className="border border-slate-600 px-3 py-1.5 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
            >
              Выйти
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4">
        {role === 'admin' && unreadAnnouncements.length > 0 && (
          <div className="mb-4 space-y-3">
            {unreadAnnouncements.map((a) => (
              <div key={a.id} className="bg-yellow-50 border border-yellow-300 rounded-2xl p-4 shadow-sm">
                <div className="flex items-start gap-2">
                  <span className="text-xl">📢</span>
                  <div className="flex-1">
                    <div className="font-semibold text-slate-900">{a.title}</div>
                    <div className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{a.text}</div>
                    <button
                      onClick={() => markRead(a.id)}
                      className="mt-3 bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700"
                    >
                      Принято
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Твой прогресс</span>
            <span className="text-sm font-medium text-slate-900">
              {completedCount} из {totalLessons}
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{
                width: totalLessons ? `${(completedCount / totalLessons) * 100}%` : '0%',
              }}
            />
          </div>
        </div>

        <input
          type="text"
          placeholder="Поиск по урокам..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="border border-slate-300 p-2.5 w-full rounded-xl mb-4 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {q && (
          <div className="mb-4">
            <p className="text-sm text-slate-500 mb-2">Найдено уроков: {filteredLessons.length}</p>
            <div className="space-y-2">
              {filteredLessons.map((l) => (
                <details key={l.id} className="bg-white rounded-xl border border-slate-200 p-3">
                  <summary className="cursor-pointer font-medium text-slate-900">
                    {l.title}
                  </summary>
                  <div className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{l.content}</div>
                  {l.image_url && (
                    <img src={l.image_url} alt="" className="mt-3 max-w-full rounded-lg" />
                  )}
                </details>
              ))}
            </div>
          </div>
        )}

        {!q && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <a href="/learn" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="text-2xl mb-1">📚</div>
                <div className="font-semibold text-slate-900">Обучение</div>
                <div className="text-xs text-slate-500">Разделы и уроки</div>
              </a>

              <a href="/quiz" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="text-2xl mb-1">❓</div>
                <div className="font-semibold text-slate-900">Проверь себя</div>
                <div className="text-xs text-slate-500">Викторина</div>
              </a>

              <a href="/documents" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="text-2xl mb-1">📄</div>
                <div className="font-semibold text-slate-900">Документы</div>
                <div className="text-xs text-slate-500">Памятки и регламенты</div>
              </a>

              {role === 'admin' && (
                <a href="/admin" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                  <div className="text-2xl mb-1">⚙️</div>
                  <div className="font-semibold text-slate-900">Админка</div>
                  <div className="text-xs text-slate-500">Управление</div>
                </a>
              )}
            </div>

            {role === 'admin' && (
              <a href="/announcements" className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition w-full">
                <div className="text-2xl">📢</div>
                <div>
                  <div className="font-semibold text-slate-900">Объявления</div>
                  <div className="text-xs text-slate-500">Важное и задачи</div>
                </div>
              </a>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
