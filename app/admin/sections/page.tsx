'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminSectionsPage() {
  const [loading, setLoading] = useState(true)
  const [sections, setSections] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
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
          supabase
            .from('sections')
            .select('*')
            .order('sort_order', { ascending: true })
            .then(({ data: s }) => {
              setSections(s ?? [])
              setLoading(false)
            })
        })
    })
  }, [router])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase
      .from('sections')
      .insert({ title, description })
    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Раздел добавлен!')
      setTitle('')
      setDescription('')
      const { data } = await supabase
        .from('sections')
        .select('*')
        .order('sort_order', { ascending: true })
      setSections(data ?? [])
    }
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/admin" className="text-sm text-slate-300">← В админку</a>
          <h1 className="text-lg font-bold">Разделы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый раздел</h2>
          <form onSubmit={handleAdd} className="space-y-3">
            <input
              type="text"
              placeholder="Название раздела"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Описание (необязательно)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
            />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Добавить раздел
            </button>
          </form>
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Существующие разделы</h2>
          <div className="space-y-2">
            {sections.map((s) => (
              <div key={s.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="font-medium text-slate-900">{s.title}</div>
                {s.description && <div className="text-xs text-slate-500">{s.description}</div>}
              </div>
            ))}
            {sections.length === 0 && <p className="text-slate-500 text-sm">Разделов пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
