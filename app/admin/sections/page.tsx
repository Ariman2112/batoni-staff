'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminSectionsPage() {
  const [loading, setLoading] = useState(true)
  const [sections, setSections] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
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
          loadSections()
          setLoading(false)
        })
    })
  }, [router])

  async function loadSections() {
    const { data } = await supabase
      .from('sections')
      .select('*')
      .order('sort_order', { ascending: true })
    setSections(data ?? [])
  }

  function startEdit(s: any) {
    setMessage('')
    setEditingId(s.id)
    setTitle(s.title)
    setDescription(s.description ?? '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setMessage('')
    setEditingId(null)
    setTitle('')
    setDescription('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editingId) {
      const { error } = await supabase
        .from('sections')
        .update({ title, description })
        .eq('id', editingId)
      if (error) {
        setMessage('Ошибка: ' + error.message)
      } else {
        setMessage('Раздел обновлён!')
        cancelEdit()
        loadSections()
      }
    } else {
      const { error } = await supabase
        .from('sections')
        .insert({ title, description })
      if (error) {
        setMessage('Ошибка: ' + error.message)
      } else {
        setMessage('Раздел добавлен!')
        setTitle('')
        setDescription('')
        loadSections()
      }
    }
  }

  async function handleDelete(s: any) {
    if (!confirm('Удалить раздел "' + s.title + '"? Все темы в нём тоже удалятся.')) return
    const { error } = await supabase.from('sections').delete().eq('id', s.id)
    if (error) {
      setMessage('Ошибка удаления: ' + error.message)
    } else {
      setMessage('Раздел удалён')
      loadSections()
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
          <h1 className="text-lg font-bold">Разделы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">
            {editingId ? 'Редактировать раздел' : 'Новый раздел'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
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
            <div className="flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editingId ? 'Сохранить' : 'Добавить раздел'}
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
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Существующие разделы</h2>
          <div className="space-y-2">
            {sections.map((s) => (
              <div key={s.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-900">{s.title}</div>
                    {s.description && <div className="text-xs text-slate-500">{s.description}</div>}
                  </div>
                  <div className="flex gap-2 shrink-0 ml-2">
                    <button
                      onClick={() => startEdit(s)}
                      className="text-blue-600 text-xs hover:underline"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(s)}
                      className="text-red-600 text-xs hover:underline"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {sections.length === 0 && <p className="text-slate-500 text-sm">Разделов пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
