'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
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
  const [openLesson, setOpenLesson] = useState<number | null>(null)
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

  if (loading) return <LoadingScreen />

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
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
                {s.description && <p className="text-sm text-slate-500 mt-0.5">{s.description}</p>}
              </div>
              {(() => {
                const secLessons = lessons.filter((l) => l.section_id === s.id)
                const doneCount = secLessons.filter((l) => isCompleted(l.id)).length
                const allDone = secLessons.length > 0 && doneCount === secLessons.length
                return (
                  <span className={`shrink-0 flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg ${allDone ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                    {allDone && (
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                    )}
                    {doneCount} из {secLessons.length}
                  </span>
                )
              })()}
            </div>

            <div className="mt-3 space-y-2">
              {lessons
                .filter((l) => l.section_id === s.id)
                .map((l) => {
                  const open = openLesson === l.id
                  const done = isCompleted(l.id)
                  return (
                    <div key={l.id} className="rounded-xl border border-slate-200 overflow-hidden">
                      <button
                        onClick={() => setOpenLesson(open ? null : l.id)}
                        className="w-full flex items-center gap-3 p-3 text-left hover:bg-slate-50 transition"
                      >
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${done ? 'bg-green-100' : 'bg-[#E8F0FE]'}`}>
                          {done ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                          )}
                        </div>
                        <span className="flex-1 font-medium text-slate-900">{l.title}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18" height="18" viewBox="0 0 24 24"
                          fill="none" stroke="currentColor" strokeWidth="2"
                          strokeLinecap="round" strokeLinejoin="round"
                          className={`text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`}
                        >
                          <path d="m9 18 6-6-6-6"/>
                        </svg>
                      </button>
                      {open && (
                        <div className="px-3 pb-3">
                          <div className="whitespace-pre-wrap text-sm text-slate-700">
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
                          {!done && (
                            <button
                              onClick={() => markCompleted(l.id)}
                              className="mt-3 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700 active:scale-95 transition"
                            >
                              Отметить как изучено
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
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
