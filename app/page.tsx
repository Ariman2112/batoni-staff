'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function Home() {
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [lessons, setLessons] = useState<any[]>([])
  const [sections, setSections] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [progress, setProgress] = useState<any[]>([])
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [reads, setReads] = useState<any[]>([])
  const [query, setQuery] = useState('')
  const [isStandalone, setIsStandalone] = useState(true)
  const [skipInstall, setSkipInstall] = useState(false)
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setUserId(data.session.user.id)
      setEmail(data.session.user.email ?? '')
      if (typeof window !== 'undefined') {
        setIsStandalone(window.matchMedia('(display-mode: standalone)').matches)
      }
      Promise.all([
        supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
        supabase.from('sections').select('*').order('sort_order', { ascending: true }),
        supabase.from('documents').select('*'),
        supabase.from('lesson_progress').select('*').eq('user_id', data.session.user.id),
        supabase.from('profiles').select('role').eq('id', data.session.user.id).single(),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }),
        supabase.from('announcement_reads').select('*').eq('user_id', data.session.user.id),
      ]).then(([l, s, d, p, profile, a, r]) => {
        setLessons(l.data ?? [])
        setSections(s.data ?? [])
        setDocuments(d.data ?? [])
        setProgress(p.data ?? [])
        setRole(profile.data?.role ?? '')
        setAnnouncements(a.data ?? [])
        setReads(r.data ?? [])
        setLoading(false)
      }).catch((err) => { console.error('LOAD ERROR:', err); setLoading(false) })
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

  if (!isStandalone && !skipInstall) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 max-w-sm text-center">
          <div className="text-4xl mb-3">📲</div>
          <h1 className="text-lg font-bold text-slate-900 mb-2">Установите приложение</h1>
          <p className="text-sm text-slate-600 mb-3">
            Чтобы пользоваться приложением, добавьте его на главный экран:
          </p>
          <p className="text-sm text-slate-700 text-left mb-2">
            <b>iPhone (Safari):</b> Поделиться → «На экран «Домой»» → Добавить
          </p>
          <p className="text-sm text-slate-700 text-left">
            <b>Android (Chrome):</b> меню (⋮) → «Установить приложение»
          </p>
          <button
            onClick={() => setSkipInstall(true)}
            className="mt-4 w-full border border-slate-300 text-slate-700 px-4 py-2 rounded-xl text-sm hover:bg-slate-50"
          >
            Продолжить в браузере
          </button>
        </div>
      </main>
    )
  }

  const q = query.trim().toLowerCase()

  const filteredLessons = q
    ? lessons.filter(
        (l) =>
          (l.title ?? '').toLowerCase().includes(q) ||
          (l.content ?? '').toLowerCase().includes(q) ||
          (l.image_caption ?? '').toLowerCase().includes(q)
      )
    : []

  const filteredSections = q
    ? sections.filter(
        (s) =>
          (s.title ?? '').toLowerCase().includes(q) ||
          (s.description ?? '').toLowerCase().includes(q)
      )
    : []

  const filteredDocuments = q
    ? documents.filter(
        (d) =>
          (d.title ?? '').toLowerCase().includes(q) ||
          (d.description ?? '').toLowerCase().includes(q)
      )
    : []

  const filteredAnnouncements = q
    ? announcements.filter(
        (a) =>
          (a.title ?? '').toLowerCase().includes(q) ||
          (a.text ?? '').toLowerCase().includes(q)
      )
    : announcements

  const totalFound =
    filteredLessons.length +
    filteredSections.length +
    filteredDocuments.length +
    filteredAnnouncements.length

  const totalLessons = lessons.length
  const completedCount = progress.length
  const unreadAnnouncements = announcements.filter((a) => !isRead(a.id))

  return (
    <main className="min-h-screen bg-[#F5F7FA] pb-10">
      <header className="bg-gradient-to-r from-[#1E2A44] to-[#2B3F6B] text-white px-4 py-4 shadow-md rounded-b-2xl">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Batoni Staff</h1>
            <p className="text-xs text-slate-400">База знаний для сотрудников</p>
          </div>
          <a
            href="/profile"
            className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-sm font-semibold text-white"
            title="Профиль"
          >
            {(email?.[0] ?? 'U').toUpperCase()}
          </a>
        </div>
      </header>

      <div className="relative max-w-2xl mx-auto px-4 mt-3 mb-3">
        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </span>
        <input
          type="text"
          placeholder="Поиск по приложению..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="border border-slate-300 p-2.5 pl-14 w-full rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="max-w-2xl mx-auto px-4 pb-4 space-y-3">
        {role === 'admin' && unreadAnnouncements.length > 0 && (
          <div className="mb-4 space-y-2">
            {unreadAnnouncements.map((a) => (
              <div
                key={a.id}
                className="bg-yellow-50 border border-yellow-300 rounded-xl px-3 py-2 shadow-sm flex items-center gap-2"
              >
                <span className="text-base shrink-0">📢</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{a.title}</div>
                  <div className="text-xs text-slate-700 line-clamp-2">{a.text}</div>
                </div>
                <button
                  onClick={() => markRead(a.id)}
                  className="shrink-0 bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs hover:bg-blue-700"
                >
                  Принято
                </button>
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
          <div className="w-full bg-[#F5F7FA] rounded-full h-2">
            <div
              className="bg-gradient-to-r from-[#3B82F6] to-[#6366F1] h-2 rounded-full transition-all"
              style={{
                width: totalLessons ? `${(completedCount / totalLessons) * 100}%` : '0%',
              }}
            />
          </div>
        </div>

        {q && (
          <div className="mb-4 space-y-4">
            <p className="text-sm text-slate-500">Найдено: {totalFound}</p>

            {filteredSections.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Разделы</h2>
                <div className="space-y-2">
                  {filteredSections.map((s) => (
                    <a
                      key={s.id}
                      href={`/learn?section=${s.id}`}
                      className="block bg-white rounded-xl border border-slate-200 p-3 hover:shadow-sm transition"
                    >
                      <div className="font-medium text-slate-900">{s.title}</div>
                      {s.description && (
                        <div className="text-sm text-slate-600 line-clamp-2">{s.description}</div>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {filteredLessons.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Темы</h2>
                <div className="space-y-2">
                  {filteredLessons.map((l) => (
                    <a
                      key={l.id}
                      href={`/learn?lesson=${l.id}`}
                      className="block bg-white rounded-xl border border-slate-200 p-3 hover:shadow-sm transition"
                    >
                      <div className="font-medium text-slate-900">{l.title}</div>
                      {(l.content || l.image_caption) && (
                        <div className="text-sm text-slate-600 line-clamp-2">
                          {(l.content || l.image_caption).slice(0, 140)}
                        </div>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {filteredDocuments.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Документы</h2>
                <div className="space-y-2">
                  {filteredDocuments.map((d) => (
                    <a
                      key={d.id}
                      href="/documents"
                      className="block bg-white rounded-xl border border-slate-200 p-3 hover:shadow-sm transition"
                    >
                      <div className="font-medium text-slate-900">{d.title}</div>
                      {d.description && (
                        <div className="text-sm text-slate-600 line-clamp-2">{d.description}</div>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {filteredAnnouncements.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Объявления</h2>
                <div className="space-y-2">
                  {filteredAnnouncements.map((a) => (
                    <a
                      key={a.id}
                      href="/announcements"
                      className="relative block bg-white rounded-xl border border-slate-200 p-3 hover:shadow-sm transition"
                    >
                      <div className="font-medium text-slate-900">{a.title}</div>
                      {a.text && (
                        <div className="text-sm text-slate-600 line-clamp-2">{a.text.slice(0, 140)}</div>
                      )}
                      {!isRead(a.id) && (
                        <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                          1
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {totalFound === 0 && (
              <p className="text-slate-500 text-sm">Ничего не найдено.</p>
            )}
          </div>
        )}

        {!q && (
          <>
            <div className="space-y-3">
              {filteredAnnouncements.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Объявления</h2>
                  <div className="space-y-2">
                    {filteredAnnouncements.map((a) => (
                      <a
                        key={a.id}
                        href="/announcements"
                        className="relative block bg-white rounded-xl border border-slate-200 p-3 hover:shadow-sm transition"
                      >
                        <div className="font-medium text-slate-900">{a.title}</div>
                        {a.text && (
                          <div className="text-sm text-slate-600 line-clamp-2">{a.text.slice(0, 140)}</div>
                        )}
                        {!isRead(a.id) && (
                          <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                            1
                          </span>
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <a href="/learn" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                  <div className="w-10 h-10 rounded-xl bg-[#E8F0FE] flex items-center justify-center mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                  </div>
                  <div className="font-semibold text-slate-900">Обучение</div>
                  <div className="text-xs text-slate-500">Разделы и темы</div>
                </a>

                <a href="/quiz" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                  <div className="w-10 h-10 rounded-xl bg-[#F1EAFE] flex items-center justify-center mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  </div>
                  <div className="font-semibold text-slate-900">Тест</div>
                  <div className="text-xs text-slate-500">Проверь знания</div>
                </a>

                <a href="/documents" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                  <div className="w-10 h-10 rounded-xl bg-[#E7F6EC] flex items-center justify-center mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  </div>
                  <div className="font-semibold text-slate-900">Документы</div>
                  <div className="text-xs text-slate-500">Памятки и регламенты</div>
                </a>

                {role === 'admin' && (
                  <a href="/admin" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
                    <div className="w-10 h-10 rounded-xl bg-[#EEF2F6] flex items-center justify-center mb-2">
                      <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    </div>
                    <div className="font-semibold text-slate-900">Админка</div>
                    <div className="text-xs text-slate-500">Управление</div>
                  </a>
                )}
              </div>

              {role === 'admin' && (
                <a href="/announcements" className="relative flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition w-full">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF4E0] flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">Объявления</div>
                    <div className="text-xs text-slate-500">Важное и задачи</div>
                  </div>
                  {unreadAnnouncements.length > 0 && (
                    <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                      {unreadAnnouncements.length}
                    </span>
                  )}
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
