'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { createDriverAccount, removeDriverAccount, updateDriverAccount } from '@/lib/accounts'
import { deleteExpense, deleteTrip, saveExpense, saveTrip } from '@/lib/ledger'
import { roundMoney } from '@/lib/money'
import type { Driver, Expense, Ledger, Trip } from '@/lib/types'

type Store = {
  ledger: Ledger
  ready: boolean
  error: string
  addDriver: (input: { name: string; contactNumber: string }) => Promise<{ login: string; password: string }>
  saveDriver: (driver: Driver) => Promise<void>
  deleteDriver: (id: string) => Promise<void>
  saveTrip: (trip: Trip) => Promise<string>
  deleteTrip: (id: string) => Promise<void>
  saveExpense: (expense: Expense) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
}

const LedgerContext = createContext<Store | null>(null)

function upsertById<T extends { id: string }>(rows: T[], next: T) {
  const index = rows.findIndex((row) => row.id === next.id)
  if (index === -1) return [next, ...rows]
  return rows.map((row) => (row.id === next.id ? next : row))
}

export function LedgerProvider({ children, initialLedger }: { children: ReactNode; initialLedger: Ledger }) {
  const [ledger, setLedger] = useState<Ledger>(initialLedger)
  const [error, setError] = useState('')

  const addDriver = useCallback(async (input: { name: string; contactNumber: string }) => {
    const created = await createDriverAccount(input)
    setLedger((current) => ({
      ...current,
      drivers: upsertById(current.drivers, {
        id: created.id,
        name: created.name,
        contactNumber: created.contactNumber,
        login: created.login,
      }),
    }))
    setError('')
    return { login: created.login, password: created.password }
  }, [])

  const saveDriver = useCallback(async (driver: Driver) => {
    const saved = await updateDriverAccount({
      id: driver.id,
      name: driver.name,
      contactNumber: driver.contactNumber,
    })
    setLedger((current) => ({
      ...current,
      drivers: current.drivers.map((row) =>
        row.id === driver.id
          ? { ...row, name: driver.name.trim(), contactNumber: driver.contactNumber.trim(), login: saved.login }
          : row,
      ),
    }))
    setError('')
  }, [])

  const deleteDriver = useCallback(async (id: string) => {
    await removeDriverAccount(id)
    setLedger((current) => {
      const tripIds = new Set(current.trips.filter((trip) => trip.driverId === id).map((trip) => trip.id))
      return {
        drivers: current.drivers.filter((driver) => driver.id !== id),
        trips: current.trips.filter((trip) => trip.driverId !== id),
        expenses: current.expenses.filter((expense) => !tripIds.has(expense.tripId)),
      }
    })
    setError('')
  }, [])

  const saveTripRow = useCallback(async (trip: Trip) => {
    const id = await saveTrip(trip)
    const next = {
      ...trip,
      id,
      guest: trip.guest.trim(),
      destination: trip.destination.trim(),
      fare: roundMoney(trip.fare),
    }
    setLedger((current) => ({ ...current, trips: upsertById(current.trips, next) }))
    setError('')
    return id
  }, [])

  const deleteTripRow = useCallback(async (id: string) => {
    await deleteTrip(id)
    setLedger((current) => ({
      ...current,
      trips: current.trips.filter((trip) => trip.id !== id),
      expenses: current.expenses.filter((expense) => expense.tripId !== id),
    }))
    setError('')
  }, [])

  const saveExpenseRow = useCallback(async (expense: Expense) => {
    const id = await saveExpense(expense)
    const next = { ...expense, id, amount: roundMoney(expense.amount), remarks: expense.remarks.trim() }
    setLedger((current) => ({ ...current, expenses: upsertById(current.expenses, next) }))
    setError('')
  }, [])

  const deleteExpenseRow = useCallback(async (id: string) => {
    await deleteExpense(id)
    setLedger((current) => ({
      ...current,
      expenses: current.expenses.filter((expense) => expense.id !== id),
    }))
    setError('')
  }, [])

  const value = useMemo<Store>(
    () => ({
      ledger,
      ready: true,
      error,
      addDriver,
      saveDriver,
      deleteDriver,
      saveTrip: saveTripRow,
      deleteTrip: deleteTripRow,
      saveExpense: saveExpenseRow,
      deleteExpense: deleteExpenseRow,
    }),
    [ledger, error, addDriver, saveDriver, deleteDriver, saveTripRow, deleteTripRow, saveExpenseRow, deleteExpenseRow],
  )

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>
}

export function useLedger() {
  const value = useContext(LedgerContext)
  if (!value) throw new Error('useLedger must be used inside LedgerProvider')
  return value
}
