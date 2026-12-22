import * as webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

webpush.setVapidDetails(
  'mailto:born21dc@mail.ru',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
  try {
    const { title, body, url } = await req.json()
    if (!title) {
      return NextResponse.json({ error: 'no title' }, { status: 400 })
    }

    const { data: subs } = await supabase.from('push_subscriptions').select('*')
    if (!subs || subs.length === 0) {
      return NextResponse.json({ sent: 0, message: 'no subscribers' })
    }

    const payload = JSON.stringify({
      title,
      body: body || '',
      url: url || '/announcements',
    })

    const results = await Promise.allSettled(
      subs.map((row) => webpush.sendNotification(row.subscription, payload))
    )

    let sent = 0
    for (let i = 0; i < results.length; i++) {
      const r = results[i]
      if (r.status === 'fulfilled') {
        sent++
      } else if (
        r.reason?.statusCode === 410 ||
        r.reason?.statusCode === 404
      ) {
        await supabase.from('push_subscriptions').delete().eq('id', subs[i].id)
      }
    }

    return NextResponse.json({ sent, total: subs.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
