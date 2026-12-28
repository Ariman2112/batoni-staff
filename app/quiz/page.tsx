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
  const [showResult, setShowResult] = useState(false)
  const [result, setResult] = useState<{ correct: number; wrong: number } | null>(null)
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

  function handleAnswer(questionId: number, optionId: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }))
  }

  function handleShowResult() {
    let correct = 0
    let wrong = 0
    questions.forEach((q) => {
      const chosen = options.find((o) => o.id === answers[q.id])
      if (chosen?.is_correct) correct++
      else wrong++
    })
    setResult({ correct, wrong })
    setShowResult(true)
  }

  function handleReset() {
    setAnswers({})
    setResult(null)
    setShowResult(false)
  }

  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined)

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto relative flex items-center justify-center h-7">
          <a
            href="/"
            className="absolute left-0 flex items-center text-slate-300 hover:text-white transition"
            title="На главную"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </a>
          <h1 className="text-lg font-bold">Тест</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {!showResult && (
          <>
            {questions.map((qq) => {
              const qOptions = options.filter((o) => o.question_id === qq.id)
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
                          onChange={() => handleAnswer(qq.id, o.id)}
                          className="accent-blue-600"
                        />
                        {o.option_text}
                      </label>
                    ))}
                  </div>
                </div>
              )
            })}

            {questions.length > 0 && (
              <button
                onClick={handleShowResult}
                disabled={!allAnswered}
                className="w-full bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 active:scale-95 transition"
              >
                {allAnswered ? 'Показать результат' : 'Ответьте на все вопросы'}
              </button>
            )}

            {questions.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-[#F1EAFE] flex items-center justify-center mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </div>
                <h2 className="text-lg font-semibold text-slate-900 mb-1">Вопросов пока нет</h2>
                <p className="text-sm text-slate-500 max-w-xs">
                  Тест появится после прохождения обучения — загляните в раздел «Обучение».
                </p>
              </div>
            )}
          </>
        )}

        {showResult && result && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 text-center">
            <div className="text-4xl mb-3">📊</div>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Результат</h2>
            <p className="text-green-600 font-medium">Верно: {result.correct}</p>
            <p className="text-red-600 font-medium">Неверно: {result.wrong}</p>
            <button
              onClick={handleReset}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 active:scale-95 transition"
            >
              Пройти заново
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
