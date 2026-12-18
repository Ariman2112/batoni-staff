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
            if (l.data && l.data.length > 0) setQuizLessonId(String(l.data[0].id))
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

  function updateOption(index: number, field: 'text' | 'correct', value: string | boolean) {
    const copy = [...options]
    // @ts-ignore
    copy[index][field] = value
    setOptions(copy)
  }

  if (loading) return <p className="p-6">Проверка доступа...</p>

  return (
    <main className="min-h-screen p-6 max-w-xl">
      <a href="/" className="text-sm text-blue-600">← На главную</a>
      <h1 className="text-2xl font-bold my-4">Админка</h1>

      <h2 className="text-lg font-semibold mt-6 mb-2">Новый раздел</h2>
      <form onSubmit={handleAddSection} className="space-y-3">
        <input
          type="text"
          placeholder="Название раздела"
          value={newSectionTitle}
          onChange={(e) => setNewSectionTitle(e.target.value)}
          className="border p-2 w-full rounded"
          required
        />
        <textarea
          placeholder="Описание (необязательно)"
          value={newSectionDescription}
          onChange={(e) => setNewSectionDescription(e.target.value)}
          className="border p-2 w-full rounded"
        />
        <button type="submit" className="bg-blue-600 text-white p-2 rounded">
          Добавить раздел
        </button>
      </form>

      <h2 className="text-lg font-semibold mt-8 mb-2">Новый урок</h2>
      <form onSubmit={handleAddLesson} className="space-y-3">
        <select
          value={sectionId}
          onChange={(e) => setSectionId(e.target.value)}
          className="border p-2 w-full rounded"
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
          className="border p-2 w-full rounded"
          required
        />
        <textarea
          placeholder="Текст урока"
          value={lessonContent}
          onChange={(e) => setLessonContent(e.target.value)}
          className="border p-2 w-full rounded h-40"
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
        {imageUrl && <img src={imageUrl} alt="" className="w-40 rounded" />}
        <button
          type="submit"
          disabled={uploading}
          className="bg-blue-600 text-white p-2 rounded disabled:opacity-50"
        >
          {uploading ? 'Загрузка фото...' : 'Добавить урок'}
        </button>
      </form>

      <h2 className="text-lg font-semibold mt-8 mb-2">Новый вопрос викторины</h2>
      <form onSubmit={handleAddQuestion} className="space-y-3">
        <select
          value={quizLessonId}
          onChange={(e) => setQuizLessonId(e.target.value)}
          className="border p-2 w-full rounded"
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
          className="border p-2 w-full rounded"
          required
        />
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="text"
              placeholder={`Вариант ${i + 1}`}
              value={opt.text}
              onChange={(e) => updateOption(i, 'text', e.target.value)}
              className="border p-2 flex-1 rounded"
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
        <button type="submit" className="bg-blue-600 text-white p-2 rounded">
          Добавить вопрос
        </button>
      </form>

      {message && <p className="mt-4 text-sm">{message}</p>}
    </main>
  )
}
