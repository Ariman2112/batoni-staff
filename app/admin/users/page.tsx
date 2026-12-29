'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminUsersPage() {
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<any[]>([])
  const [totalLessons, setTotalLessons] = useState(0)
  const [progressByUser, setProgressByUser] = useState<Record<string, number>>({})
  const [lessons, setLessons] = useState<any[]>([])
  const [progressList, setProgressList] = useState<any[]>([])
  const [readsList, setReadsList] = useState<any[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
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
    const [p, prog, l, reads] = await Promise.all([
      supabase.rpc('get_all_profiles'),
      supabase.from('lesson_progress').select('*'),
      supabase.from('lessons').select('id, title'),
      supabase.from('announcement_reads').select('*'),
    ])
    setUsers((p.data as any[]) ?? [])
    setLessons(l.data ?? [])
    setProgressList(prog.data ?? [])
    setReadsList(reads.data ?? [])
    setTotalLessons(l.data?.length ?? 0)
    const counts: Record<string, number> = {}
    ;(prog.data ?? []).forEach((row: any) => {
      counts[row.user_id] = (counts[row.user_id] ?? 0) + 1
    })
    setProgressByUser(counts)
  }

  async function changeRole(userId: string, role: string) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId)
    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Роль обновлена')
      loadData()
    }
  }

  function lessonsOfUser(userId: string) {
    const ids = progressList.filter((r) => r.user_id === userId).map((r) => r.lesson_id)
    return lessons.filter((l) => ids.includes(l.id))
  }

  function readsOfUser(userId: string) {
    return readsList.filter((r) => r.user_id === userId).length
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
          <h1 className="text-lg font-bold">Сотрудники</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {users.map((u) => {
          const isOpen = expanded === u.id
          const done = progressByUser[u.id] ?? 0
          const userLessons = lessonsOfUser(u.id)
          const reads = readsOfUser(u.id)
          return (
            <div key={u.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setExpanded(isOpen ? null : u.id)}
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {u.full_name || '(без имени)'}
                  </div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={u.role}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="border border-slate-300 rounded-lg text-xs p-1.5"
                  >
                    <option value="reader">reader</option>
                    <option value="editor">editor</option>
                    <option value="admin">admin</option>
                  </select>
                  <span className="text-slate-400 text-sm">{isOpen ? '▲' : '▼'}</span>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-sm text-slate-700">
                    <span className="text-slate-500">Дата рождения: </span>
                    {u.birth_date || '—'}
                  </div>
                  <div className="text-sm text-slate-700">
                    <span className="text-slate-500">Регистрация: </span>
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                  </div>
                  <div className="text-sm text-slate-700">
                    <span className="text-slate-500">Прочитано объявлений: </span>
                    {reads}
                  </div>
                  <div className="text-sm text-slate-700">
                    <span className="text-slate-500">Пройдено уроков: </span>
                    {done} из {totalLessons}
                  </div>
                  {userLessons.length > 0 && (
                    <div>
                      <div className="text-xs text-slate-500 mb-1">Изученные уроки:</div>
                      <ul className="text-sm text-slate-700 list-disc list-inside space-y-0.5">
                        {userLessons.map((l: any) => (
                          <li key={l.id}>{l.title}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-500">Прогресс</span>
                  <span className="text-xs font-medium text-slate-700">
                    {done} из {totalLessons}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full"
                    style={{
                      width: totalLessons
                        ? `${(done / totalLessons) * 100}%`
                        : '0%',
                    }}
                  />
                </div>
              </div>
            </div>
          )
        })}
        {users.length === 0 && <p className="text-slate-500 text-center">Сотрудников пока нет</p>}
        {message && <p className="text-sm text-slate-600">{message}</p>}
      </div>
    </main>
  )
}
