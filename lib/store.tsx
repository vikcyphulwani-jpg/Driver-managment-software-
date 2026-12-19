'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { removeDriverAccount, updateDriverAccount } from '@/lib/accounts'
import {
  deleteExpense,
  deleteTrip,
  loadLedger,
  saveExpense,
  saveTrip,
} from '@/lib/ledger'
import { seedLedger } from '@/lib/model'
import type { Driver, Expense, Ledger, Trip } from '@/lib/types'

type Store = {
  ledger: Ledger
  ready: boolean
  error: string
  refresh: () => Promise<void>
  saveDriver: (driver: Driver) => Promise<void>
  deleteDriver: (id: string) => Promise<void>
  saveTrip: (trip: Trip) => Promise<string>
  deleteTrip: (id: string) => Promise<void>
  saveExpense: (expense: Expense) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
}

const LedgerContext = createContext<Store | null>(null)

export function LedgerProvider({ children }: { children: ReactNode }) {
  const [ledger, setLedger] = useState<Ledger>(seedLedger)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setLedger(await loadLedger())
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the book from Supabase.')
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value: Store = {
    ledger,
    ready,
    error,
    refresh,
    saveDriver: async (driver) => {
      await updateDriverAccount({
        id: driver.id,
        name: driver.name,
        contactNumber: driver.contactNumber,
      })
      await refresh()
    },
    deleteDriver: async (id) => {
      await removeDriverAccount(id)
      await refresh()
    },
    saveTrip: async (trip) => {
      const id = await saveTrip(trip)
      await refresh()
      return id
    },
    deleteTrip: async (id) => {
      await deleteTrip(id)
      await refresh()
    },
    saveExpense: async (expense) => {
      await saveExpense(expense)
      await refresh()
    },
    deleteExpense: async (id) => {
      await deleteExpense(id)
      await refresh()
    },
  }

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>
}

export function useLedger() {
  const value = useContext(LedgerContext)
  if (!value) throw new Error('useLedger must be used inside LedgerProvider')
  return value
}
