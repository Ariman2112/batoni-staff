'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function Home() {
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [sections, setSections] = useState<any[]>([])
  const [lessons, setLessons] = useState<any[]>([])
  const [progress, setProgress] = useState<any[]>([])
  const [questions, setQuestions] = useState<any[]>([])
  const [options, setOptions] = useState<any[]>([])
  const [query, setQuery] = useState('')
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [results, setResults] = useState<Record<number, boolean>>({})
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setEmail(data.session.user.email ?? '')
      setUserId(data.session.user.id)
      Promise.all([
        supabase.from('sections').select('*').order('sort_order', { ascending: true }),
        supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
        supabase.from('lesson_progress').select('*').eq('user_id', data.session.user.id),
        supabase.from('quiz_questions').select('*'),
        supabase.from('quiz_options').select('*'),
      ]).then(([s, l, p, q, o]) => {
        setSections(s.data ?? [])
        setLessons(l.data ?? [])
        setProgress(p.data ?? [])
        setQuestions(q.data ?? [])
        setOptions(o.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  async function markCompleted(lessonId: number) {
    const { error } = await supabase
      .from('lesson_progress')
      .insert({ user_id: userId, lesson_id: lessonId, completed: true })
    if (!error) {
      const { data } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', userId)
      setProgress(data ?? [])
    }
  }

  function isCompleted(lessonId: number) {
    return progress.some((p) => p.lesson_id === lessonId)
  }

  function checkAnswer(questionId: number) {
    const chosenId = answers[questionId]
    if (!chosenId) return
    const chosen = options.find((o) => o.id === chosenId)
    setResults((prev) => ({ ...prev, [questionId]: !!chosen?.is_correct }))
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  const q = query.trim().toLowerCase()
  const filteredLessons = q
    ? lessons.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          (l.content ?? '').toLowerCase().includes(q)
      )
    : lessons

  const totalLessons = lessons.length
  const completedCount = progress.length

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Batoni Staff</h1>
            <p className="text-sm text-slate-500">База знаний для сотрудников</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 hidden sm:inline">{email}</span>
            <button
              onClick={handleLogout}
              className="border border-slate-300 px-3 py-1.5 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
            >
              Выйти
            </button>
          </div>
        </header>

        <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Твой прогресс</span>
            <span className="text-sm font-medium text-slate-900">
              {completedCount} из {totalLessons}
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{
                width: totalLessons ? `${(completedCount / totalLessons) * 100}%` : '0%',
              }}
            />
          </div>
        </div>

        <input
          type="text"
          placeholder="Поиск по урокам..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="border border-slate-300 p-2.5 w-full rounded-xl mb-4 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {q && (
          <div className="mb-4">
            <p className="text-sm text-slate-500 mb-2">Найдено уроков: {filteredLessons.length}</p>
            <div className="space-y-2">
              {filteredLessons.map((l) => (
                <details key={l.id} className="bg-white rounded-xl border border-slate-200 p-3">
                  <summary className="cursor-pointer font-medium text-slate-900">
                    {l.title}
                  </summary>
                  <div className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{l.content}</div>
                  {l.image_url && (
                    <img src={l.image_url} alt="" className="mt-3 max-w-full rounded-lg" />
                  )}
                </details>
              ))}
            </div>
          </div>
        )}

        {!q && (
          <div className="space-y-4">
            {sections.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
                {s.description && <p className="text-sm text-slate-500 mb-3">{s.description}</p>}

                <div className="mt-3 space-y-2">
                  {lessons
                    .filter((l) => l.section_id === s.id)
                    .map((l) => {
                      const lessonQuestions = questions.filter((qq) => qq.lesson_id === l.id)
                      return (
                        <details key={l.id} className="rounded-xl border border-slate-200 p-3">
                          <summary className="cursor-pointer font-medium text-slate-900">
                            {isCompleted(l.id) ? '✅ ' : ''}
                            {l.title}
                          </summary>
                          <div className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                            {l.content}
                          </div>
                          {l.image_url && (
                            <img src={l.image_url} alt="" className="mt-3 max-w-full rounded-lg" />
                          )}
                          {!isCompleted(l.id) && (
                            <button
                              onClick={() => markCompleted(l.id)}
                              className="mt-3 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700"
                            >
                              Отметить как изучено
                            </button>
                          )}

                          {lessonQuestions.length > 0 && (
                            <div className="mt-4 border-t border-slate-100 pt-3">
                              <h3 className="font-semibold text-slate-900 mb-2">Проверь себя</h3>
                              {lessonQuestions.map((qq) => {
                                const qOptions = options.filter((o) => o.question_id === qq.id)
                                const result = results[qq.id]
                                return (
                                  <div key={qq.id} className="mb-4">
                                    <p className="text-sm font-medium text-slate-800 mb-2">{qq.question}</p>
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
                            </div>
                          )}
                        </details>
                      )
                    })}
                </div>
              </div>
            ))}
            {sections.length === 0 && (
              <p className="text-slate-500 text-center">Разделов пока нет</p>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
