'use client'

import LoadingScreen from '@/app/components/LoadingScreen'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/supabase'
import PushSubscribeButton from '@/app/components/PushSubscribeButton'

export default function AnnouncementsPage() {
  const [loading, setLoading] = useState(true)
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [reads, setReads] = useState<any[]>([])
  const [userId, setUserId] = useState('')
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login')
        return
      }
      setUserId(data.session.user.id)
      Promise.all([
        supabase.from('announcements').select('*').order('created_at', { ascending: false }),
        supabase.from('announcement_reads').select('*').eq('user_id', data.session.user.id),
      ]).then(([a, r]) => {
        setAnnouncements(a.data ?? [])
        setReads(r.data ?? [])
        setLoading(false)
      })
    })
  }, [router])

  async function markRead(announcementId: number) {
    const { error } = await supabase
      .from('announcement_reads')
      .insert({ announcement_id: announcementId, user_id: userId })
    if (!error) {
      const { data } = await supabase
        .from('announcement_reads')
        .select('*')
        .eq('user_id', userId)
      setReads(data ?? [])
    }
  }

  function isRead(announcementId: number) {
    return reads.some((r) => r.announcement_id === announcementId)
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
          <h1 className="text-lg font-bold">Объявления</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <PushSubscribeButton />
        {announcements.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">{a.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {new Date(a.created_at).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <div className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{a.text}</div>
            <div className="mt-3">
              {isRead(a.id) ? (
                <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                  Вы ознакомлены
                </span>
              ) : (
                <button
                  onClick={() => markRead(a.id)}
                  className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700"
                >
                  Принято
                </button>
              )}
            </div>
          </div>
        ))}
        {announcements.length === 0 && (
          <p className="text-slate-500 text-center">Объявлений пока нет</p>
        )}
      </div>
    </main>
  )
}
