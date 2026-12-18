import { Suspense } from 'react'
import { supabase } from '@/supabase'

async function LessonContent({ id }: { id: string }) {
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
    </div>
  )
}

export default async function LessonPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams
  if (!id) return <main className="p-6">Не указан id урока</main>

  return (
    <main className="min-h-screen p-6">
      <a href="/" className="text-sm text-blue-600">← Назад</a>
      <Suspense fallback={<p>Загрузка...</p>}>
        <LessonContent id={id} />
      </Suspense>
    </main>
  )
}
