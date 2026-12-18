'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/supabase'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        window.location.href = '/login'
      } else {
        setLoading(false)
      }
    })
  }, [])

  if (loading) return <p className="p-6">Проверка входа...</p>
  return <>{children}</>
}
