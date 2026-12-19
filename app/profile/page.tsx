'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'

export default function ProfilePage() {
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [progressCount, setProgressCount] = useState(0)
  const [totalLessons, setTotalLessons] = useState(0)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const [notes, setNotes] = useState<any[]>([])
  const [noteText, setNoteText] = useState('')
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null)
  const [noteMessage, setNoteMessage] = useState('')

  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setEmail(data.session.user.email ?? '')
      const userId = data.session.user.id

      Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('lesson_progress').select('*').eq('user_id', userId),
        supabase.from('lessons').select('id'),
        supabase.from('notes').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      ]).then(([profile, progress, lessons, notesData]) => {
        setFullName(profile.data?.full_name ?? '')
        setBirthDate(profile.data?.birth_date ?? '')
        setProgressCount(progress.data?.length ?? 0)
        setTotalLessons(lessons.data?.length ?? 0)
        setNotes(notesData.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, birth_date: birthDate })
      .eq('id', data.session.user.id)
    setSaving(false)
    setMessage(error ? 'Ошибка: ' + error.message : 'Сохранено!')
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault()
    if (!noteText.trim()) return
    const { data } = await supabase.auth.getSession()
    if (!data.session) return

    if (editingNoteId) {
      const { error } = await supabase
        .from('notes')
        .update({ text: noteText })
        .eq('id', editingNoteId)
      if (error) {
        setNoteMessage('Ошибка: ' + error.message)
      } else {
        setNoteMessage('Заметка обновлена')
        setEditingNoteId(null)
        setNoteText('')
        reloadNotes(data.session.user.id)
      }
    } else {
      const { error } = await supabase
        .from('notes')
        .insert({ user_id: data.session.user.id, text: noteText })
      if (error) {
        setNoteMessage('Ошибка: ' + error.message)
      } else {
        setNoteMessage('Заметка добавлена')
        setNoteText('')
        reloadNotes(data.session.user.id)
      }
    }
  }

  async function reloadNotes(userId: string) {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    setNotes(data ?? [])
  }

  function startEditNote(n: any) {
    setEditingNoteId(n.id)
    setNoteText(n.text)
  }

  function cancelEditNote() {
    setEditingNoteId(null)
    setNoteText('')
  }

  async function handleDeleteNote(noteId: number) {
    if (!confirm('Удалить заметку?')) return
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    const { error } = await supabase.from('notes').delete().eq('id', noteId)
    if (error) {
      setNoteMessage('Ошибка удаления: ' + error.message)
    } else {
      setNoteMessage('Заметка удалена')
      reloadNotes(data.session.user.id)
    }
  }

  if (loading) return <p className="p-6 text-center text-slate-500">Загрузка...</p>

  return (
    <main className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-sm text-slate-300">← На главную</a>
          <h1 className="text-lg font-bold">Профиль</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <p className="text-sm text-slate-500">Email</p>
          <p className="font-medium text-slate-900">{email}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Прогресс</span>
            <span className="text-sm font-medium text-slate-900">
              {progressCount} из {totalLessons}
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{
                width: totalLessons ? `${(progressCount / totalLessons) * 100}%` : '0%',
              }}
            />
          </div>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <h2 className="font-semibold text-slate-900">Мои данные</h2>
          <div>
            <label className="text-xs text-slate-500">ФИО</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg mt-1"
              placeholder="Иванов Иван Иванович"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">Дата рождения</label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg mt-1"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 active:scale-95 transition"
          >
            {saving ? 'Сохранение...' : 'Сохранить'}
          </button>
          {message && <p className="text-sm text-slate-600">{message}</p>}
        </form>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <h2 className="font-semibold text-slate-900">Мои заметки</h2>

          <form onSubmit={handleAddNote} className="space-y-2">
            <textarea
              placeholder="Напишите заметку для себя..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="border border-slate-300 p-2 w-full rounded-lg h-24"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 active:scale-95 transition"
              >
                {editingNoteId ? 'Сохранить' : 'Добавить заметку'}
              </button>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={cancelEditNote}
                  className="border border-slate-300 px-4 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
                >
                  Отмена
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2">
            {notes.map((n) => (
              <div key={n.id} className="border border-slate-200 rounded-lg p-2 text-sm">
                <div className="whitespace-pre-wrap text-slate-800">{n.text}</div>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => startEditNote(n)}
                    className="text-blue-600 text-xs hover:underline"
                  >
                    Изменить
                  </button>
                  <button
                    onClick={() => handleDeleteNote(n.id)}
                    className="text-red-600 text-xs hover:underline"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            ))}
            {notes.length === 0 && <p className="text-slate-500 text-sm">Заметок пока нет</p>}
          </div>

          {noteMessage && <p className="text-sm text-slate-600">{noteMessage}</p>}
        </div>
      </div>
    </main>
  )
}
