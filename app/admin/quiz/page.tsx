'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function AdminQuizPage() {
  const [loading, setLoading] = useState(true)
  const [lessons, setLessons] = useState<any[]>([])
  const [questions, setQuestions] = useState<any[]>([])
  const [options, setOptions] = useState<any[]>([])
  const [lessonId, setLessonId] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [opts, setOpts] = useState([
    { id: null as number | null, text: '', correct: false },
    { id: null as number | null, text: '', correct: false },
    { id: null as number | null, text: '', correct: false },
    { id: null as number | null, text: '', correct: false },
  ])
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
    const [l, q, o] = await Promise.all([
      supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
      supabase.from('quiz_questions').select('*'),
      supabase.from('quiz_options').select('*'),
    ])
    setLessons(l.data ?? [])
    setQuestions(q.data ?? [])
    setOptions(o.data ?? [])
    if (!lessonId && l.data && l.data.length > 0) setLessonId(String(l.data[0].id))
  }

  function startEdit(q: any) {
    setMessage('')
    setEditingId(q.id)
    setLessonId(String(q.lesson_id))
    setQuestionText(q.question)
    const qOpts = options.filter((o) => o.question_id === q.id)
    const filled = [0, 1, 2, 3].map((i) => {
      const o = qOpts[i]
      return o
        ? { id: o.id, text: o.option_text, correct: o.is_correct }
        : { id: null, text: '', correct: false }
    })
    setOpts(filled)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setMessage('')
    setEditingId(null)
    setQuestionText('')
    setOpts([
      { id: null, text: '', correct: false },
      { id: null, text: '', correct: false },
      { id: null, text: '', correct: false },
      { id: null, text: '', correct: false },
    ])
  }

  function updateOpt(index: number, field: 'text' | 'correct', value: string | boolean) {
    const copy = [...opts]
    // @ts-ignore
    copy[index][field] = value
    setOpts(copy)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editingId) {
      const { error: qError } = await supabase
        .from('quiz_questions')
        .update({ lesson_id: Number(lessonId), question: questionText })
        .eq('id', editingId)
      if (qError) {
        setMessage('Ошибка: ' + qError.message)
        return
      }
      for (const o of opts) {
        if (o.id) {
          await supabase
            .from('quiz_options')
            .update({ option_text: o.text, is_correct: o.correct })
            .eq('id', o.id)
        } else if (o.text.trim() !== '') {
          await supabase.from('quiz_options').insert({
            question_id: editingId,
            option_text: o.text,
            is_correct: o.correct,
          })
        }
      }
      setMessage('Вопрос обновлён!')
      cancelEdit()
      loadData()
    } else {
      const { data: q, error: qError } = await supabase
        .from('quiz_questions')
        .insert({ lesson_id: Number(lessonId), question: questionText })
        .select()
        .single()
      if (qError || !q) {
        setMessage('Ошибка вопроса: ' + (qError?.message ?? 'неизвестно'))
        return
      }
      const toInsert = opts
        .filter((o) => o.text.trim() !== '')
        .map((o) => ({
          question_id: q.id,
          option_text: o.text,
          is_correct: o.correct,
        }))
      const { error: oError } = await supabase.from('quiz_options').insert(toInsert)
      if (oError) {
        setMessage('Ошибка вариантов: ' + oError.message)
      } else {
        setMessage('Вопрос добавлен!')
        cancelEdit()
        loadData()
      }
    }
  }

  async function handleDelete(q: any) {
    if (!confirm('Удалить вопрос "' + q.question + '"?')) return
    const { error } = await supabase.from('quiz_questions').delete().eq('id', q.id)
    if (error) {
      setMessage('Ошибка удаления: ' + error.message)
    } else {
      setMessage('Вопрос удалён')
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
          <h1 className="text-lg font-bold">Тест</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">
            {editingId ? 'Редактировать вопрос' : 'Новый вопрос'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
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
              onChange={(e) => { setQuestionText(e.target.value); setMessage('') }}
              className="border border-slate-300 p-2 w-full rounded-lg"
              required
            />
            {opts.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Вариант ${i + 1}`}
                  value={o.text}
                  onChange={(e) => updateOpt(i, 'text', e.target.value)}
                  className="border border-slate-300 p-2 flex-1 rounded-lg"
                />
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={o.correct}
                    onChange={(e) => updateOpt(i, 'correct', e.target.checked)}
                  />
                  Верный
                </label>
              </div>
            ))}
            <div className="flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editingId ? 'Сохранить' : 'Добавить вопрос'}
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
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Существующие вопросы</h2>
          <div className="space-y-2">
            {questions.map((q) => (
              <div key={q.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-slate-900">{q.question}</div>
                  <div className="flex gap-2 shrink-0 ml-2">
                    <button
                      onClick={() => startEdit(q)}
                      className="text-blue-600 text-xs hover:underline"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(q)}
                      className="text-red-600 text-xs hover:underline"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {questions.length === 0 && <p className="text-slate-500 text-sm">Вопросов пока нет</p>}
          </div>
        </div>
      </div>
    </main>
  )
}
