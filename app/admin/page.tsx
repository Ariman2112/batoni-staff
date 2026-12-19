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
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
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
            <div className="font-semibold text-slate-900">Уроки</div>
            <div className="text-xs text-slate-500">Добавить урок</div>
          </a>

          <a href="/admin/quiz" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="text-2xl mb-1">❓</div>
            <div className="font-semibold text-slate-900">Викторина</div>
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
