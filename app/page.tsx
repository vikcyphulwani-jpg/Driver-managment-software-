import { redirect } from 'next/navigation'
import { App } from '@/components/App'
import { roleFromClaims } from '@/lib/auth'
import { loadLedger } from '@/lib/ledger'
import { createClient } from '@/lib/supabase/server'

export default async function Page() {
  const supabase = await createClient()
  const ledgerPromise = loadLedger(supabase)
  const { data } = await supabase.auth.getClaims()
  const role = roleFromClaims(data?.claims)
  if (!role) redirect('/login')
  return <App role={role} initialLedger={await ledgerPromise} />
}
