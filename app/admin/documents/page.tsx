'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminDocumentsPage() {
  const [loading, setLoading] = useState(true)
  const [documents, setDocuments] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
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
          loadDocuments()
          setLoading(false)
        })
    })
  }, [router])

  async function loadDocuments() {
    const { data } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false })
    setDocuments(data ?? [])
  }

  function startEdit(d: any) {
    setMessage('')
    setEditingId(d.id)
    setTitle(d.title)
    setDescription(d.description ?? '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setMessage('')
    setEditingId(null)
    setTitle('')
    setDescription('')
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingId) return
    const { error } = await supabase
      .from('documents')
      .update({ title, description: description || null })
      .eq('id', editingId)
    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Документ обновлён!')
      cancelEdit()
      loadDocuments()
    }
  }

  async function handleUpload(file: File) {
    if (!title.trim()) {
      setMessage('Сначала впишите название документа')
      return
    }
    setUploading(true)
    setMessage('Загрузка документа...')
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_')
    const fileName = `${Date.now()}-${safeName}`
    const { error } = await supabase.storage.from('documents').upload(fileName, file)
    if (error) {
      setMessage('Ошибка загрузки: ' + error.message)
      setUploading(false)
      return
    }
    const { data } = supabase.storage.from('documents').getPublicUrl(fileName)
    const { error: dbError } = await supabase.from('documents').insert({
      title,
      description: description || null,
      file_url: data.publicUrl,
    })
    if (dbError) {
      setMessage('Ошибка сохранения: ' + dbError.message)
    } else {
      setMessage('Документ загружен!')
      setTitle('')
      setDescription('')
      loadDocuments()
    }
    setUploading(false)
  }

  async function handleDelete(doc: any) {
    if (!confirm('Удалить документ "' + doc.title + '"?')) return
    const filePath = doc.file_url.split('/documents/')[1]
    if (filePath) {
      await supabase.storage.from('documents').remove([decodeURIComponent(filePath)])
    }
    const { error } = await supabase.from('documents').delete().eq('id', doc.id)
    if (error) {
      setMessage('Ошибка удаления: ' + error.message)
    } else {
      setMessage('Документ удалён')
      loadDocuments()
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
          <h1 className="text-lg font-bold">Документы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">
            {editingId ? 'Редактировать документ' : 'Новый документ'}
          </h2>
          {editingId ? (
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <input
                type="text"
                placeholder="Название документа"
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
                  Сохранить
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="border border-slate-300 px-4 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
                >
                  Отмена
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Название документа"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="border border-slate-300 p-2 w-full rounded-lg"
              />
              <textarea
                placeholder="Описание (необязательно)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border border-slate-300 p-2 w-full rounded-lg"
              />
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleUpload(file)
                }}
                className="w-full"
                disabled={uploading}
              />
              <p className="text-xs text-slate-500">
                {uploading ? 'Загрузка...' : 'Выберите файл — он сразу загрузится'}
              </p>
            </div>
          )}
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Загруженные</h2>
          <div className="space-y-2">
            {documents.map((d) => (
              <div key={d.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900 truncate">{d.title}</span>
                  <div className="flex gap-2 shrink-0 ml-2">
                    <button
                      onClick={() => startEdit(d)}
                      className="text-blue-600 text-xs hover:underline"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(d)}
                      className="text-red-600 text-xs hover:underline"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {documents.length === 0 && <p className="text-slate-500 text-sm">Документов пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
