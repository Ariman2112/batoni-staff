'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminQuizPage() {
  const [loading, setLoading] = useState(true)
  const [lessons, setLessons] = useState<any[]>([])
  const [lessonId, setLessonId] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [options, setOptions] = useState([
    { text: '', correct: false },
    { text: '', correct: false },
    { text: '', correct: false },
    { text: '', correct: false },
  ])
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
            .from('lessons')
            .select('*')
            .order('sort_order', { ascending: true })
            .then(({ data: l }) => {
              setLessons(l ?? [])
              if (l && l.length > 0) setLessonId(String(l[0].id))
              setLoading(false)
            })
        })
    })
  }, [router])

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault()
    const { data: q, error: qError } = await supabase
      .from('quiz_questions')
      .insert({ lesson_id: Number(lessonId), question: questionText })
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

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/admin" className="text-sm text-slate-300">← В админку</a>
          <h1 className="text-lg font-bold">Викторина</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Новый вопрос</h2>
          <form onSubmit={handleAddQuestion} className="space-y-3">
            <select
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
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
          {message && <p className="text-sm text-slate-600 mt-2">{message}</p>}
        </div>
      </div>
    </main>
  )
}
