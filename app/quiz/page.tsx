'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function QuizPage() {
  const [loading, setLoading] = useState(true)
  const [questions, setQuestions] = useState<any[]>([])
  const [options, setOptions] = useState<any[]>([])
  const [lessons, setLessons] = useState<any[]>([])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [results, setResults] = useState<Record<number, boolean>>({})
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      Promise.all([
        supabase.from('quiz_questions').select('*'),
        supabase.from('quiz_options').select('*'),
        supabase.from('lessons').select('*'),
      ]).then(([q, o, l]) => {
        setQuestions(q.data ?? [])
        setOptions(o.data ?? [])
        setLessons(l.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

  function checkAnswer(questionId: number) {
    const chosenId = answers[questionId]
    if (!chosenId) return
    const chosen = options.find((o) => o.id === chosenId)
    setResults((prev) => ({ ...prev, [questionId]: !!chosen?.is_correct }))
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
          <h1 className="text-lg font-bold">Проверь себя</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {questions.map((qq) => {
          const qOptions = options.filter((o) => o.question_id === qq.id)
          const result = results[qq.id]
          const lesson = lessons.find((l) => l.id === qq.lesson_id)

          return (
            <div key={qq.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
              {lesson && <p className="text-xs text-slate-400 mb-1">{lesson.title}</p>}
              <p className="text-sm font-medium text-slate-900 mb-2">{qq.question}</p>
              <div className="space-y-1.5">
                {qOptions.map((o) => (
                  <label
                    key={o.id}
                    className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name={`question-${qq.id}`}
                      checked={answers[qq.id] === o.id}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [qq.id]: o.id }))
                      }
                      className="accent-blue-600"
                    />
                    {o.option_text}
                  </label>
                ))}
              </div>
              <button
                onClick={() => checkAnswer(qq.id)}
                className="mt-2 bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700"
              >
                Проверить
              </button>
              {result !== undefined && (
                <p
                  className={`mt-2 text-sm font-medium ${
                    result ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {result ? '✅ Правильно!' : '❌ Неправильно'}
                </p>
              )}
            </div>
          )
        })}
        {questions.length === 0 && (
          <p className="text-slate-500 text-center">Вопросов пока нет</p>
        )}
      </div>
    </main>
  )
}
