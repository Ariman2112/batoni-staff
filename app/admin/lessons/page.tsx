'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminLessonsPage() {
  const [loading, setLoading] = useState(true)
  const [sections, setSections] = useState<any[]>([])
  const [lessons, setLessons] = useState<any[]>([])
  const [sectionId, setSectionId] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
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
          Promise.all([
            supabase.from('sections').select('*').order('sort_order', { ascending: true }),
            supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
          ]).then(([s, l]) => {
            setSections(s.data ?? [])
            setLessons(l.data ?? [])
            if (s.data && s.data.length > 0) setSectionId(String(s.data[0].id))
            setLoading(false)
          })
        })
    })
  }, [router])

  async function handleUploadImage(file: File) {
    setUploading(true)
    setMessage('Загрузка фото...')
    const fileName = `${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('lesson-images').upload(fileName, file)
    if (error) {
      setMessage('Ошибка загрузки фото: ' + error.message)
      setUploading(false)
      return
    }
    const { data } = supabase.storage.from('lesson-images').getPublicUrl(fileName)
    setImageUrl(data.publicUrl)
    setMessage('Фото загружено!')
    setUploading(false)
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (uploading) {
      setMessage('Подождите, фото ещё загружается...')
      return
    }
    const { error } = await supabase.from('lessons').insert({
      section_id: Number(sectionId),
      title,
      content,
      image_url: imageUrl || null,
    })
    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Урок добавлен!')
      setTitle('')
      setContent('')
      setImageUrl('')
      const { data } = await supabase
        .from('lessons')
        .select('*')
        .order('sort_order', { ascending: true })
      setLessons(data ?? [])
    }
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/admin" className="text-sm text-slate-300">← В админку</a>
          <h1 className="text-lg font-bold">Уроки</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый урок</h2>
          <form onSubmit={handleAdd} className="space-y-3">
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Заголовок урока"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Текст урока"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg h-40"
              required
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleUploadImage(file)
              }}
              className="w-full"
            />
            {imageUrl && <img src={imageUrl} alt="" className="w-40 rounded-lg" />}
            <button
              type="submit"
              disabled={uploading}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {uploading ? 'Загрузка фото...' : 'Добавить урок'}
            </button>
          </form>
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Существующие уроки</h2>
          <div className="space-y-2">
            {lessons.map((l) => (
              <div key={l.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="font-medium text-slate-900">{l.title}</div>
              </div>
            ))}
            {lessons.length === 0 && <p className="text-slate-500 text-sm">Уроков пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
