import { monthKey } from '@/lib/format'
import { isMoneyAmount, subtractMoney, sumMoney } from '@/lib/money'
import type { Driver, Expense, ExpenseCategory, Ledger, Trip } from '@/lib/types'
import { EXPENSE_CATEGORIES } from '@/lib/types'

export function seedLedger(): Ledger {
  return { drivers: [], trips: [], expenses: [] }
}

type LedgerIndex = {
  drivers: Map<string, Driver>
  trips: Map<string, Trip>
  expensesByTrip: Map<string, Expense[]>
}

const ledgerIndexes = new WeakMap<Ledger, LedgerIndex>()

function indexLedger(ledger: Ledger) {
  const cached = ledgerIndexes.get(ledger)
  if (cached) return cached
  const drivers = new Map(ledger.drivers.map((driver) => [driver.id, driver]))
  const trips = new Map(ledger.trips.map((trip) => [trip.id, trip]))
  const expensesByTrip = new Map<string, Expense[]>()
  for (const expense of ledger.expenses) {
    const list = expensesByTrip.get(expense.tripId) ?? []
    list.push(expense)
    expensesByTrip.set(expense.tripId, list)
  }
  const next = { drivers, trips, expensesByTrip }
  ledgerIndexes.set(ledger, next)
  return next
}

export function driverName(ledger: Ledger, id: string) {
  return indexLedger(ledger).drivers.get(id)?.name ?? 'Removed driver'
}

export function tripById(ledger: Ledger, id: string) {
  return indexLedger(ledger).trips.get(id)
}

export function blankDriver(): Driver {
  return { id: '', name: '', contactNumber: '', login: '' }
}

export function blankTrip(driverId: string, date: string): Trip {
  return {
    id: '',
    date,
    driverId,
    guest: '',
    destination: '',
    fare: 0,
  }
}

export function blankExpense(tripId: string): Expense {
  return { id: '', tripId, category: 'CNG', amount: 0, remarks: '' }
}

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return EXPENSE_CATEGORIES.includes(value as ExpenseCategory)
}

export function validateDriver(driver: Driver) {
  const errors: Record<string, string> = {}
  if (!driver.name.trim()) errors.name = 'Enter the driver name.'
  if (driver.contactNumber.trim().replace(/\s+/g, '').length < 6) {
    errors.contactNumber = 'Enter a contact number with at least 6 digits.'
  }
  return errors
}

export function validateTrip(trip: Trip) {
  const errors: Record<string, string> = {}
  if (!trip.driverId) errors.driverId = 'Choose the driver.'
  if (!trip.guest.trim()) errors.guest = 'Enter the guest name.'
  if (!trip.destination.trim()) errors.destination = 'Enter where they are going.'
  if (!trip.date) errors.date = 'Enter the date.'
  if (!isMoneyAmount(trip.fare)) errors.fare = 'Enter the fare in rupees and paise, or zero.'
  return errors
}

export function validateExpense(expense: Expense) {
  const errors: Record<string, string> = {}
  if (!expense.tripId) errors.tripId = 'Choose the trip.'
  if (!isExpenseCategory(expense.category)) errors.category = 'Choose the expense type.'
  if (!isMoneyAmount(expense.amount)) errors.amount = 'Enter the amount in rupees and paise, or zero.'
  return errors
}

export function tripExpenses(ledger: Ledger, tripId: string) {
  return indexLedger(ledger).expensesByTrip.get(tripId) ?? []
}

export function tripExpenseTotal(ledger: Ledger, tripId: string) {
  return sumMoney(tripExpenses(ledger, tripId).map((expense) => expense.amount))
}

export function tripSavings(ledger: Ledger, trip: Trip) {
  return subtractMoney(trip.fare, tripExpenseTotal(ledger, trip.id))
}

export type Totals = {
  trips: number
  earnings: number
  expenses: number
  savings: number
}

export function totalsFor(ledger: Ledger, trips: Trip[]): Totals {
  const tripIds = new Set(trips.map((trip) => trip.id))
  const earnings = sumMoney(trips.map((trip) => trip.fare))
  const expenses = sumMoney(
    ledger.expenses.filter((expense) => tripIds.has(expense.tripId)).map((expense) => expense.amount),
  )
  return { trips: trips.length, earnings, expenses, savings: subtractMoney(earnings, expenses) }
}

export function tripsOn(ledger: Ledger, iso: string) {
  return ledger.trips.filter((trip) => trip.date === iso)
}

export function expensesOn(ledger: Ledger, iso: string) {
  const tripIds = new Set(tripsOn(ledger, iso).map((trip) => trip.id))
  return ledger.expenses.filter((expense) => tripIds.has(expense.tripId))
}

export function tripsInMonth(ledger: Ledger, key: string) {
  return ledger.trips.filter((trip) => monthKey(trip.date) === key)
}

export function daysInMonth(ledger: Ledger, key: string) {
  const groups = new Map<string, Trip[]>()
  for (const trip of tripsInMonth(ledger, key)) {
    const list = groups.get(trip.date) ?? []
    list.push(trip)
    groups.set(trip.date, list)
  }
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, trips]) => ({ date, ...totalsFor(ledger, trips) }))
}
