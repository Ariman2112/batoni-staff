'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AnnouncementsPage() {
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setLoading(false)
    })
  }, [router])

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
          <h1 className="text-lg font-bold">Объявления</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 text-center">
          <div className="text-4xl mb-3">📢</div>
          <h2 className="text-lg font-semibold text-slate-900 mb-1">Важное и задачи</h2>
          <p className="text-sm text-slate-500">
            Здесь будут объявления. Пока раздел в разработке.
          </p>
        </div>
      </div>
    </main>
  )
}
