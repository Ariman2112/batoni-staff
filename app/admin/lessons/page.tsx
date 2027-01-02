'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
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
  const [imageCaption, setImageCaption] = useState('')
  const [uploading, setUploading] = useState(false)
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
          loadData()
          setLoading(false)
        })
    })
  }, [router])

  async function loadData() {
    const [s, l] = await Promise.all([
      supabase.from('sections').select('*').order('sort_order', { ascending: true }),
      supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
    ])
    setSections(s.data ?? [])
    setLessons(l.data ?? [])
    if (!sectionId && s.data && s.data.length > 0) setSectionId(String(s.data[0].id))
  }

  function startEdit(l: any) {
    setMessage('')
    setEditingId(l.id)
    setSectionId(String(l.section_id))
    setTitle(l.title)
    setContent(l.content ?? '')
    setImageUrl(l.image_url ?? '')
    setImageCaption(l.image_caption ?? '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setMessage('')
    setEditingId(null)
    setTitle('')
    setContent('')
    setImageUrl('')
    setImageCaption('')
  }

  async function handleUploadImage(file: File) {
    setUploading(true)
    setMessage('Загрузка фото...')
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (uploading) {
      setMessage('Подождите, фото ещё загружается...')
      return
    }
    if (editingId) {
      const { error } = await supabase
        .from('lessons')
        .update({
          section_id: Number(sectionId),
          title,
          content,
          image_url: imageUrl || null,
          image_caption: imageCaption || null,
        })
        .eq('id', editingId)
      if (error) {
        setMessage('Ошибка: ' + error.message)
      } else {
        setMessage('Урок обновлён!')
        cancelEdit()
        loadData()
      }
    } else {
      const { error } = await supabase.from('lessons').insert({
        section_id: Number(sectionId),
        title,
        content,
        image_url: imageUrl || null,
        image_caption: imageCaption || null,
      })
      if (error) {
        setMessage('Ошибка: ' + error.message)
      } else {
        setMessage('Урок добавлен!')
        setTitle('')
        setContent('')
        setImageUrl('')
        setImageCaption('')
        loadData()
      }
    }
  }

  async function handleDelete(l: any) {
    if (!confirm('Удалить урок "' + l.title + '"?')) return
    const { error } = await supabase.from('lessons').delete().eq('id', l.id)
    if (error) {
      setMessage('Ошибка удаления: ' + error.message)
    } else {
      setMessage('Урок удалён')
      loadData()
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
          <h1 className="text-lg font-bold">Темы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">
            {editingId ? 'Редактировать урок' : 'Новый урок'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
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
            {imageUrl && (
              <div className="flex items-center gap-3">
                <img src={imageUrl} alt="" className="w-40 rounded-lg" />
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('')
                    setImageCaption('')
                  }}
                  className="text-sm text-red-600 border border-red-300 px-3 py-1.5 rounded-lg hover:bg-red-50"
                >
                  Удалить фото
                </button>
              </div>
            )}
            <input
              type="text"
              placeholder="Подпись к фото (что на нём)"
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={uploading}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? 'Загрузка фото...' : editingId ? 'Сохранить' : 'Добавить урок'}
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
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Существующие темы</h2>
          <div className="space-y-2">
            {lessons.map((l) => (
              <div key={l.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-slate-900">{l.title}</div>
                  <div className="flex gap-2 shrink-0 ml-2">
                    <button
                      onClick={() => startEdit(l)}
                      className="text-blue-600 text-xs hover:underline"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(l)}
                      className="text-red-600 text-xs hover:underline"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {lessons.length === 0 && <p className="text-slate-500 text-sm">Уроков пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
