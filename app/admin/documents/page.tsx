'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminDocumentsPage() {
  const [loading, setLoading] = useState(true)
  const [documents, setDocuments] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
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
          supabase
            .from('documents')
            .select('*')
            .order('created_at', { ascending: false })
            .then(({ data: docs }) => {
              setDocuments(docs ?? [])
              setLoading(false)
            })
        })
    })
  }, [router])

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
      const { data: docs } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false })
      setDocuments(docs ?? [])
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
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
    }
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/admin" className="text-sm text-slate-300">← В админку</a>
          <h1 className="text-lg font-bold">Документы</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый документ</h2>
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
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Загруженные</h2>
          <div className="space-y-2">
            {documents.map((d) => (
              <div key={d.id} className="flex items-center justify-between border border-slate-200 rounded-lg p-2 text-sm">
                <span className="font-medium text-slate-900 truncate">{d.title}</span>
                <button
                  onClick={() => handleDelete(d)}
                  className="text-red-600 text-xs hover:underline shrink-0 ml-2"
                >
                  Удалить
                </button>
              </div>
            ))}
            {documents.length === 0 && <p className="text-slate-500 text-sm">Документов пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
