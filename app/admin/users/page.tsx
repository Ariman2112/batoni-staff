'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminUsersPage() {
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<any[]>([])
  const [totalLessons, setTotalLessons] = useState(0)
  const [progressByUser, setProgressByUser] = useState<Record<string, number>>({})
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
    const [p, prog, l] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: true }),
      supabase.from('lesson_progress').select('user_id'),
      supabase.from('lessons').select('id'),
    ])
    setUsers(p.data ?? [])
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

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/admin" className="text-sm text-slate-300">← В админку</a>
          <h1 className="text-lg font-bold">Сотрудники</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {users.map((u) => (
          <div key={u.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900">
                  {u.full_name || '(без имени)'}
                </div>
                <div className="text-xs text-slate-500">{u.email}</div>
              </div>
              <select
                value={u.role}
                onChange={(e) => changeRole(u.id, e.target.value)}
                className="border border-slate-300 rounded-lg text-xs p-1.5"
              >
                <option value="reader">reader</option>
                <option value="editor">editor</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-500">Прогресс</span>
                <span className="text-xs font-medium text-slate-700">
                  {progressByUser[u.id] ?? 0} из {totalLessons}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5">
                <div
                  className="bg-blue-600 h-1.5 rounded-full"
                  style={{
                    width: totalLessons
                      ? `${((progressByUser[u.id] ?? 0) / totalLessons) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>
          </div>
        ))}
        {users.length === 0 && <p className="text-slate-500 text-center">Сотрудников пока нет</p>}
        {message && <p className="text-sm text-slate-600">{message}</p>}
      </div>
    </main>
  )
}
