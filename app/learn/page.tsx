'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function LearnPage() {
  const [loading, setLoading] = useState(true)
  const [sections, setSections] = useState<any[]>([])
  const [lessons, setLessons] = useState<any[]>([])
  const [progress, setProgress] = useState<any[]>([])
  const [userId, setUserId] = useState('')
  const [modalImage, setModalImage] = useState<string | null>(null)
  const [modalCaption, setModalCaption] = useState<string>('')
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setUserId(data.session.user.id)
      Promise.all([
        supabase.from('sections').select('*').order('sort_order', { ascending: true }),
        supabase.from('lessons').select('*').order('sort_order', { ascending: true }),
        supabase.from('lesson_progress').select('*').eq('user_id', data.session.user.id),
      ]).then(([s, l, p]) => {
        setSections(s.data ?? [])
        setLessons(l.data ?? [])
        setProgress(p.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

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
          <h1 className="text-lg font-bold">Обучение</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {sections.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
            {s.description && <p className="text-sm text-slate-500 mb-3">{s.description}</p>}

            <div className="mt-3 space-y-2">
              {lessons
                .filter((l) => l.section_id === s.id)
                .map((l) => (
                  <details key={l.id} className="rounded-xl border border-slate-200 p-3">
                    <summary className="cursor-pointer font-medium text-slate-900">
                      {isCompleted(l.id) ? '✅ ' : ''}
                      {l.title}
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {l.content}
                    </div>
                    {l.image_url && (
                      <button
                        onClick={() => {
                          setModalImage(l.image_url)
                          setModalCaption(l.image_caption ?? '')
                        }}
                        className="mt-3 block"
                      >
                        <img src={l.image_url} alt="" className="max-w-full rounded-lg cursor-zoom-in" />
                      </button>
                    )}
                    {!isCompleted(l.id) && (
                      <button
                        onClick={() => markCompleted(l.id)}
                        className="mt-3 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700 active:scale-95 transition"
                      >
                        Отметить как изучено
                      </button>
                    )}
                  </details>
                ))}
            </div>
          </div>
        ))}
        {sections.length === 0 && (
          <p className="text-slate-500 text-center">Разделов пока нет</p>
        )}
      </div>

      {modalImage && (
        <div
          onClick={() => setModalImage(null)}
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="max-w-2xl w-full">
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setModalImage(null)}
                className="text-white bg-white/10 rounded-full w-9 h-9 flex items-center justify-center text-xl"
              >
                ×
              </button>
            </div>
            <img src={modalImage} alt="" className="w-full rounded-xl max-h-[70vh] object-contain bg-black" />
            {modalCaption && (
              <p className="text-white text-sm mt-3 text-center">{modalCaption}</p>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
