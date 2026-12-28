'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
  const [usersCount, setUsersCount] = useState<number | null>(null)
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
          setLoading(false)
          supabase.rpc('get_all_profiles').then(({ data }) => {
            setUsersCount((data as any[])?.length ?? 0)
          })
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
          <h1 className="text-lg font-bold">Админка</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4">
        <div className="grid grid-cols-2 gap-3">
          <a href="/admin/sections" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-[#E8F0FE] flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
            </div>
            <div className="font-semibold text-slate-900">Разделы</div>
            <div className="text-xs text-slate-500">Создать раздел</div>
          </a>

          <a href="/admin/lessons" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-[#E8F0FE] flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </div>
            <div className="font-semibold text-slate-900">Темы</div>
            <div className="text-xs text-slate-500">Добавить урок</div>
          </a>

          <a href="/admin/quiz" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-[#F1EAFE] flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <div className="font-semibold text-slate-900">Тест</div>
            <div className="text-xs text-slate-500">Вопросы</div>
          </a>

          <a href="/admin/announcements" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-[#FFF4E0] flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>
            </div>
            <div className="font-semibold text-slate-900">Объявления</div>
            <div className="text-xs text-slate-500">Важное</div>
          </a>

          <a href="/admin/documents" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-[#E7F6EC] flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <div className="font-semibold text-slate-900">Документы</div>
            <div className="text-xs text-slate-500">Памятки</div>
          </a>

          <a href="/admin/users" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-[#EEF2F6] flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div className="font-semibold text-slate-900">Сотрудники</div>
            <div className="text-xs text-slate-500">
              {usersCount === null ? 'Загрузка...' : `${usersCount} ${usersCount === 1 ? 'сотрудник' : usersCount < 5 ? 'сотрудника' : 'сотрудников'}`}
            </div>
          </a>
        </div>
      </div>
    </main>
  )
}
