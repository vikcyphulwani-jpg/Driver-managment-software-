import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { isExpenseCategory, seedLedger } from '@/lib/model'
import { roundMoney } from '@/lib/money'
import type { Expense, Ledger, Trip } from '@/lib/types'

const PAGE = 1000

function asId(value: number | string) {
  return String(value)
}

function asNumber(value: number | string) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? roundMoney(parsed) : 0
}

async function fetchAll<T>(
  load: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
) {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await load(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    const page = data ?? []
    rows.push(...page)
    if (page.length < PAGE) break
  }
  return rows
}

export async function loadLedger(supabase: SupabaseClient = createClient()): Promise<Ledger> {
  const [drivers, trips, expenses] = await Promise.all([
    fetchAll((from, to) => supabase.from('drivers').select('id, name, contact_number, login').order('name').range(from, to)),
    fetchAll((from, to) =>
      supabase
        .from('trips')
        .select('id, driver_id, trip_date, guest, destination, fare')
        .order('trip_date', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from('expenses')
        .select('id, trip_id, category, amount, remarks')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    ),
  ])

  return {
    drivers: drivers.map((row) => ({
      id: asId(row.id),
      name: row.name,
      contactNumber: row.contact_number,
      login: row.login,
    })),
    trips: trips.map((row) => ({
      id: asId(row.id),
      date: row.trip_date,
      driverId: asId(row.driver_id),
      guest: row.guest,
      destination: row.destination,
      fare: asNumber(row.fare),
    })),
    expenses: expenses.map((row) => ({
      id: asId(row.id),
      tripId: asId(row.trip_id),
      category: isExpenseCategory(row.category) ? row.category : 'Other',
      amount: asNumber(row.amount),
      remarks: row.remarks ?? '',
    })),
  }
}

export async function saveTrip(trip: Trip) {
  const supabase = createClient()
  const payload = {
    driver_id: Number(trip.driverId),
    trip_date: trip.date,
    guest: trip.guest.trim(),
    destination: trip.destination.trim(),
    fare: roundMoney(trip.fare),
  }
  if (trip.id) {
    const { error } = await supabase.from('trips').update(payload).eq('id', trip.id)
    if (error) throw new Error(error.message)
    return trip.id
  }
  const { data, error } = await supabase.from('trips').insert(payload).select('id').single()
  if (error) throw new Error(error.message)
  return asId(data.id)
}

export async function deleteTrip(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('trips').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function saveExpense(expense: Expense) {
  const supabase = createClient()
  const payload = {
    trip_id: Number(expense.tripId),
    category: expense.category,
    amount: roundMoney(expense.amount),
    remarks: expense.remarks.trim(),
  }
  if (expense.id) {
    const { error } = await supabase.from('expenses').update(payload).eq('id', expense.id)
    if (error) throw new Error(error.message)
    return expense.id
  }
  const { data, error } = await supabase.from('expenses').insert(payload).select('id').single()
  if (error) throw new Error(error.message)
  return asId(data.id)
}

export async function deleteExpense(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export { seedLedger }
