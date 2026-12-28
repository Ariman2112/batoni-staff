'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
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
        })
    })
  }, [router])

  if (loading) return <p className="p-6 text-center text-slate-500">Проверка доступа...</p>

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
            <div className="text-2xl mb-1">📚</div>
            <div className="font-semibold text-slate-900">Разделы</div>
            <div className="text-xs text-slate-500">Создать раздел</div>
          </a>

          <a href="/admin/lessons" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="text-2xl mb-1">📝</div>
            <div className="font-semibold text-slate-900">Темы</div>
            <div className="text-xs text-slate-500">Добавить урок</div>
          </a>

          <a href="/admin/quiz" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="text-2xl mb-1">❓</div>
            <div className="font-semibold text-slate-900">Тест</div>
            <div className="text-xs text-slate-500">Вопросы</div>
          </a>

          <a href="/admin/announcements" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="text-2xl mb-1">📢</div>
            <div className="font-semibold text-slate-900">Объявления</div>
            <div className="text-xs text-slate-500">Важное</div>
          </a>

          <a href="/admin/documents" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="text-2xl mb-1">📄</div>
            <div className="font-semibold text-slate-900">Документы</div>
            <div className="text-xs text-slate-500">Памятки</div>
          </a>

          <a href="/admin/users" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="text-2xl mb-1">👥</div>
            <div className="font-semibold text-slate-900">Сотрудники</div>
            <div className="text-xs text-slate-500">Список и прогресс</div>
          </a>
        </div>
      </div>
    </main>
  )
}
