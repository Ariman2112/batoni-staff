import { Suspense } from 'react'
import { supabase } from '@/supabase'

async function LessonContent({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams
  if (!id) return <div>Не указан id урока</div>

  const { data: lesson, error } = await supabase
    .from('lessons')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !lesson) {
    return <div>Урок не найден</div>
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mt-4">{lesson.title}</h1>
      <div className="mt-4 whitespace-pre-wrap">{lesson.content}</div>
      {lesson.image_url && (
        <img src={lesson.image_url} alt="" className="mt-3 max-w-full rounded" />
      )}
    </div>
  )
}

export default function LessonPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return (
    <main className="min-h-screen p-6">
      <a href="/" className="text-sm text-blue-600">← Назад</a>
      <Suspense fallback={<p>Загрузка...</p>}>
        <LessonContent searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
