'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
  const [sections, setSections] = useState<any[]>([])
  const [lessons, setLessons] = useState<any[]>([])
  const [sectionId, setSectionId] = useState('')
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonContent, setLessonContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')

  const [newSectionTitle, setNewSectionTitle] = useState('')
  const [newSectionDescription, setNewSectionDescription] = useState('')

  const [quizLessonId, setQuizLessonId] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [options, setOptions] = useState([
    { text: '', correct: false },
    { text: '', correct: false },
    { text: '', correct: false },
    { text: '', correct: false },
  ])

  const [announcements, setAnnouncements] = useState<any[]>([])
  const [annTitle, setAnnTitle] = useState('')
  const [annText, setAnnText] = useState('')
  const [readsCount, setReadsCount] = useState<Record<number, number>>({})

  const [docTitle, setDocTitle] = useState('')
  const [docDescription, setDocDescription] = useState('')
  const [docUploading, setDocUploading] = useState(false)
  const [documents, setDocuments] = useState<any[]>([])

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
            supabase.from('announcements').select('*').order('created_at', { ascending: false }),
            supabase.from('announcement_reads').select('announcement_id'),
            supabase.from('documents').select('*').order('created_at', { ascending: false }),
          ]).then(([s, l, a, r, d]) => {
            setSections(s.data ?? [])
            setLessons(l.data ?? [])
            setAnnouncements(a.data ?? [])
            setDocuments(d.data ?? [])
            if (s.data && s.data.length > 0) setSectionId(String(s.data[0].id))
            if (l.data && l.data.length > 0) setQuizLessonId(String(l.data[0].id))

            const counts: Record<number, number> = {}
            ;(r.data ?? []).forEach((row: any) => {
              counts[row.announcement_id] = (counts[row.announcement_id] ?? 0) + 1
            })
            setReadsCount(counts)
            setLoading(false)
          })
        })
    })
  }, [router])

  async function handleAddSection(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase
      .from('sections')
      .insert({ title: newSectionTitle, description: newSectionDescription })
    if (error) {
      setMessage('Ошибка раздела: ' + error.message)
    } else {
      setMessage('Раздел добавлен!')
      setNewSectionTitle('')
      setNewSectionDescription('')
      const { data } = await supabase
        .from('sections')
        .select('*')
        .order('sort_order', { ascending: true })
      setSections(data ?? [])
    }
  }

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

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault()
    if (uploading) {
      setMessage('Подождите, фото ещё загружается...')
      return
    }
    const { error } = await supabase.from('lessons').insert({
      section_id: Number(sectionId),
      title: lessonTitle,
      content: lessonContent,
      image_url: imageUrl || null,
    })
    if (error) {
      setMessage('Ошибка урока: ' + error.message)
    } else {
      setMessage('Урок добавлен!')
      setLessonTitle('')
      setLessonContent('')
      setImageUrl('')
      const { data } = await supabase
        .from('lessons')
        .select('*')
        .order('sort_order', { ascending: true })
      setLessons(data ?? [])
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault()
    const { data: q, error: qError } = await supabase
      .from('quiz_questions')
      .insert({ lesson_id: Number(quizLessonId), question: questionText })
      .select()
      .single()

    if (qError || !q) {
      setMessage('Ошибка вопроса: ' + (qError?.message ?? 'неизвестно'))
      return
    }

    const opts = options
      .filter((o) => o.text.trim() !== '')
      .map((o) => ({
        question_id: q.id,
        option_text: o.text,
        is_correct: o.correct,
      }))

    const { error: oError } = await supabase.from('quiz_options').insert(opts)
    if (oError) {
      setMessage('Ошибка вариантов: ' + oError.message)
    } else {
      setMessage('Вопрос добавлен!')
      setQuestionText('')
      setOptions([
        { text: '', correct: false },
        { text: '', correct: false },
        { text: '', correct: false },
        { text: '', correct: false },
      ])
    }
  }

  async function handleAddAnnouncement(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase
      .from('announcements')
      .insert({ title: annTitle, text: annText })
    if (error) {
      setMessage('Ошибка объявления: ' + error.message)
    } else {
      setMessage('Объявление добавлено!')
      setAnnTitle('')
      setAnnText('')
      const { data } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
      setAnnouncements(data ?? [])
    }
  }

  async function handleUploadDocument(file: File) {
    if (!docTitle.trim()) {
      setMessage('Сначала впишите название документа')
      return
    }
    setDocUploading(true)
    setMessage('Загрузка документа...')
    const safeName = file.name
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_+/g, '_')
    const fileName = `${Date.now()}-${safeName}`
    const { error } = await supabase.storage.from('documents').upload(fileName, file)
    if (error) {
      setMessage('Ошибка загрузки документа: ' + error.message)
      setDocUploading(false)
      return
    }
    const { data } = supabase.storage.from('documents').getPublicUrl(fileName)
    const { error: dbError } = await supabase.from('documents').insert({
      title: docTitle,
      description: docDescription || null,
      file_url: data.publicUrl,
    })
    if (dbError) {
      setMessage('Ошибка сохранения: ' + dbError.message)
    } else {
      setMessage('Документ загружен!')
      setDocTitle('')
      setDocDescription('')
    }
    setDocUploading(false)
  }

  async function handleDeleteDocument(doc: any) {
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

  function updateOption(index: number, field: 'text' | 'correct', value: string | boolean) {
    const copy = [...options]
    // @ts-ignore
    copy[index][field] = value
    setOptions(copy)
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Проверка доступа...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
          <h1 className="text-lg font-bold">Админка</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый раздел</h2>
          <form onSubmit={handleAddSection} className="space-y-3">
            <input
              type="text"
              placeholder="Название раздела"
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Описание (необязательно)"
              value={newSectionDescription}
              onChange={(e) => setNewSectionDescription(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
            />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Добавить раздел
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый урок</h2>
          <form onSubmit={handleAddLesson} className="space-y-3">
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
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Текст урока"
              value={lessonContent}
              onChange={(e) => setLessonContent(e.target.value)}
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
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый вопрос викторины</h2>
          <form onSubmit={handleAddQuestion} className="space-y-3">
            <select
              value={quizLessonId}
              onChange={(e) => setQuizLessonId(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Текст вопроса"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            {options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Вариант ${i + 1}`}
                  value={opt.text}
                  onChange={(e) => updateOption(i, 'text', e.target.value)}
                  className="border border-slate-300 p-2 flex-1 rounded-lg"
                />
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={opt.correct}
                    onChange={(e) => updateOption(i, 'correct', e.target.checked)}
                  />
                  Верный
                </label>
              </div>
            ))}
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Добавить вопрос
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новое объявление</h2>
          <form onSubmit={handleAddAnnouncement} className="space-y-3">
            <input
              type="text"
              placeholder="Заголовок"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            <textarea
              placeholder="Текст объявления"
              value={annText}
              onChange={(e) => setAnnText(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg h-32"
              required
            />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Добавить объявление
            </button>
          </form>

          {announcements.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-700">Опубликованные:</h3>
              {announcements.map((a) => (
                <div key={a.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                  <div className="font-medium text-slate-900">{a.title}</div>
                  <div className="text-xs text-slate-500">
                    Ознакомились: {readsCount[a.id] ?? 0}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый документ</h2>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Название документа"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
            />
            <textarea
              placeholder="Описание (необязательно)"
              value={docDescription}
              onChange={(e) => setDocDescription(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg"
            />
            <input
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleUploadDocument(file)
              }}
              className="w-full"
              disabled={docUploading}
            />
            <p className="text-xs text-slate-500">
              {docUploading ? 'Загрузка...' : 'Выберите файл — он сразу загрузится и появится в разделе «Документы»'}
            </p>

            {documents.length > 0 && (
              <div className="mt-4 space-y-2">
                <h3 className="text-sm font-semibold text-slate-700">Загруженные:</h3>
                {documents.map((d) => (
                  <div key={d.id} className="flex items-center justify-between border border-slate-200 rounded-lg p-2 text-sm">
                    <span className="font-medium text-slate-900 truncate">{d.title}</span>
                    <button
                      onClick={() => handleDeleteDocument(d)}
                      className="text-red-600 text-xs hover:underline shrink-0 ml-2"
                    >
                      Удалить
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {message && <p className="text-sm text-slate-600">{message}</p>}
      </div>
    </main>
  )
}
