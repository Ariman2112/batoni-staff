'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export default function PushSubscribeButton() {
  const [status, setStatus] = useState<'idle' | 'subscribed' | 'denied' | 'unsupported'>('idle')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setStatus('unsupported')
      return
    }
    navigator.serviceWorker.ready.then(async (reg) => {
      const sub = await reg.pushManager.getSubscription()
      if (sub) setStatus('subscribed')
    })
  }, [])

  async function subscribe() {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Сначала войдите в аккаунт')
        return
      }

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setStatus('denied')
        return
      }

      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      await navigator.serviceWorker.ready

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
        ),
      })

      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub, userId: user.id }),
      })

      if (!res.ok) {
        const err = await res.json()
        alert('Ошибка подписки: ' + (err.error || res.status))
        return
      }

      setStatus('subscribed')
    } catch (e: any) {
      alert('Ошибка: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'unsupported') return null

  if (status === 'subscribed') {
    return (
      <div className="text-sm text-green-600 bg-green-50 px-4 py-2 rounded-xl">
        ✓ Уведомления включены
      </div>
    )
  }

  if (status === 'denied') {
    return (
      <div className="text-sm text-red-500 bg-red-50 px-4 py-2 rounded-xl">
        Уведомления запрещены в настройках браузера
      </div>
    )
  }

  return (
    <button
      onClick={subscribe}
      disabled={loading}
      className="text-sm font-medium text-white bg-[#2B3F6B] px-4 py-2 rounded-xl disabled:opacity-50"
    >
      {loading ? 'Подключаем...' : '🔔 Включить уведомления'}
    </button>
  )
}
