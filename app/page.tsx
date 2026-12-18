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

  if (loading) return <p className="p-6">Загрузка...</p>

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
    <main className="min-h-screen p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Batoni Staff</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-zinc-500">{email}</span>
          <button onClick={handleLogout} className="border px-3 py-1 rounded hover:bg-zinc-100">
            Выйти
          </button>
        </div>
      </div>

      <p className="text-sm text-zinc-600 mb-4">
        Пройдено: {completedCount} из {totalLessons}
      </p>

      <input
        type="text"
        placeholder="Поиск по урокам..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="border p-2 w-full max-w-md rounded mb-4"
      />

      {q && (
        <div className="mb-4">
          <p className="text-sm text-zinc-500 mb-2">Найдено уроков: {filteredLessons.length}</p>
          <div className="space-y-2">
            {filteredLessons.map((l) => (
              <details key={l.id} className="border rounded p-2">
                <summary className="cursor-pointer font-medium">{l.title}</summary>
                <div className="mt-2 whitespace-pre-wrap text-sm text-zinc-700">{l.content}</div>
                {l.image_url && (
                  <img src={l.image_url} alt="" className="mt-3 max-w-full rounded" />
                )}
              </details>
            ))}
          </div>
        </div>
      )}

      {!q && (
        <div className="space-y-4">
          {sections.map((s) => (
            <div key={s.id} className="border p-4 rounded">
              <h2 className="text-xl font-semibold">{s.title}</h2>
              {s.description && <p className="text-sm text-zinc-500 mb-2">{s.description}</p>}
              <div className="mt-2 space-y-2">
                {lessons
                  .filter((l) => l.section_id === s.id)
                  .map((l) => {
                    const lessonQuestions = questions.filter((qq) => qq.lesson_id === l.id)
                    return (
                      <details key={l.id} className="border rounded p-2">
                        <summary className="cursor-pointer font-medium">
                          {isCompleted(l.id) ? '✅ ' : ''}
                          {l.title}
                        </summary>
                        <div className="mt-2 whitespace-pre-wrap text-sm text-zinc-700">{l.content}</div>
                        {l.image_url && (
                          <img src={l.image_url} alt="" className="mt-3 max-w-full rounded" />
                        )}
                        {!isCompleted(l.id) && (
                          <button
                            onClick={() => markCompleted(l.id)}
                            className="mt-3 bg-green-600 text-white px-3 py-1 rounded text-sm"
                          >
                            Отметить как изучено
                          </button>
                        )}

                        {lessonQuestions.length > 0 && (
                          <div className="mt-4 border-t pt-3">
                            <h3 className="font-semibold mb-2">Проверь себя</h3>
                            {lessonQuestions.map((qq) => {
                              const qOptions = options.filter((o) => o.question_id === qq.id)
                              const result = results[qq.id]
                              return (
                                <div key={qq.id} className="mb-4">
                                  <p className="text-sm font-medium mb-1">{qq.question}</p>
                                  <div className="space-y-1">
                                    {qOptions.map((o) => (
                                      <label key={o.id} className="flex items-center gap-2 text-sm">
                                        <input
                                          type="radio"
                                          name={`question-${qq.id}`}
                                          checked={answers[qq.id] === o.id}
                                          onChange={() =>
                                            setAnswers((prev) => ({ ...prev, [qq.id]: o.id }))
                                          }
                                        />
                                        {o.option_text}
                                      </label>
                                    ))}
                                  </div>
                                  <button
                                    onClick={() => checkAnswer(qq.id)}
                                    className="mt-2 bg-blue-600 text-white px-3 py-1 rounded text-sm"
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
          {sections.length === 0 && <p className="text-zinc-500">Разделов пока нет</p>}
        </div>
      )}
    </main>
  )
}
