import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    return Response.json({ ok: false, error: 'Missing Supabase environment variables.' }, { status: 500 })
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.getClaims()

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 502 })
  }

  const drivers = await supabase.from('drivers').select('id').limit(1)
  const trips = await supabase.from('trips').select('id').limit(1)
  const expenses = await supabase.from('expenses').select('id').limit(1)

  return Response.json({
    ok: true,
    project: new URL(url).host,
    auth: 'reachable',
    tables: {
      drivers: drivers.error ? drivers.error.message : 'ready',
      trips: trips.error ? trips.error.message : 'ready',
      expenses: expenses.error ? expenses.error.message : 'ready',
    },
  })
}
