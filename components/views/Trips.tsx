'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { formatDay, formatFullDay, rupees, todayISO } from '@/lib/format'
import { roundMoney } from '@/lib/money'
import {
  blankExpense,
  blankTrip,
  driverName,
  totalsFor,
  tripExpenseTotal,
  tripExpenses,
  tripSavings,
  validateExpense,
  validateTrip,
} from '@/lib/model'
import { useLedger } from '@/lib/store'
import type { Role } from '@/lib/auth'
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory, type Trip } from '@/lib/types'
import { Drawer, Empty, Field, PageHead } from '@/components/ui'

export function Trips({
  role,
  startNew,
  onCloseNew,
}: {
  role: Role
  startNew: boolean
  onCloseNew: () => void
}) {
  const { ledger, ready, error, saveTrip, deleteTrip, saveExpense, deleteExpense } = useLedger()
  const [draft, setDraft] = useState<Trip | null>(() =>
    startNew && ready ? blankTrip(ledger.drivers[0]?.id ?? '', todayISO()) : null,
  )
  const [day, setDay] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Trip | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const trips = [...ledger.trips]
    .filter((trip) => !day || trip.date === day)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  const tripIds = new Set(trips.map((trip) => trip.id))
  const expenses = ledger.expenses.filter((expense) => tripIds.has(expense.tripId))
  const totals = totalsFor(ledger, trips)
  const scopeLabel = day ? formatFullDay(day) : 'All days'

  useEffect(() => {
    if (!startNew || !ready) return
    setDraft((current) => current ?? blankTrip(ledger.drivers[0]?.id ?? '', todayISO()))
  }, [startNew, ready, ledger.drivers])

  function closeDraft() {
    setDraft(null)
    if (startNew) onCloseNew()
  }

  async function confirmRemove() {
    if (!pendingDelete) return
    setDeleteError('')
    try {
      await deleteTrip(pendingDelete.id)
      setPendingDelete(null)
      if (draft?.id === pendingDelete.id) closeDraft()
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : 'Could not delete the trip.')
    }
  }

  return (
    <div className="wrap">
      <PageHead
        kicker={role === 'driver' ? 'My trips' : 'Trips'}
        title={role === 'driver' ? 'My trips' : 'Trips'}
        lede={
          role === 'driver'
            ? 'Enter the trip the owner gave you, then add your expenses and remarks.'
            : 'Drivers enter their own trips and expenses. You can see every trip and the company totals.'
        }
      >
        <button
          type="button"
          className="btn"
          onClick={() => setDraft(blankTrip(ledger.drivers[0]?.id ?? '', todayISO()))}
          disabled={!ready || ledger.drivers.length === 0}
        >
          Enter trip
        </button>
      </PageHead>

      {error ? <p className="form-error">{error}</p> : null}
      {deleteError ? <p className="form-error">{deleteError}</p> : null}
      {pendingDelete ? (
        <div className="card confirm-card">
          <p>
            Delete the trip for {pendingDelete.guest} and all of its expenses?
          </p>
          <div className="filter-actions">
            <button type="button" className="btn secondary" onClick={() => setPendingDelete(null)}>
              Keep
            </button>
            <button type="button" className="btn danger" onClick={() => void confirmRemove()}>
              Delete
            </button>
          </div>
        </div>
      ) : null}

      <section className="card filter-card">
        <div className="filter-bar">
          <label className="field compact">
            <span>Day</span>
            <input type="date" value={day} onChange={(event) => setDay(event.target.value)} />
          </label>
          <div className="filter-actions">
            <button type="button" className="btn secondary" onClick={() => setDay(todayISO())}>
              Today
            </button>
            <button type="button" className="btn secondary" onClick={() => setDay('')}>
              All days
            </button>
          </div>
        </div>
        <p className="card-intro">Showing {scopeLabel}.</p>
      </section>

      {role === 'admin' && ready ? (
        <section className="stats three" aria-label={scopeLabel}>
          <article className="stat">
            <span>Earnings</span>
            <b>{rupees(totals.earnings)}</b>
          </article>
          <article className="stat">
            <span>Expenses</span>
            <b>{rupees(totals.expenses)}</b>
          </article>
          <article className="stat">
            <span>Savings</span>
            <b>{rupees(totals.savings)}</b>
          </article>
        </section>
      ) : null}

      {!ready ? (
        <div className="card">
          <Empty title="Opening the book" text="Loading trips from Supabase." />
        </div>
      ) : trips.length === 0 ? (
        <div className="card">
          <Empty
            title={day ? 'No trips on this day' : 'No trips yet'}
            text={day ? 'Choose another day, or enter a trip for this date.' : 'After the owner gives a trip, the driver can enter it here.'}
          />
        </div>
      ) : (
        <>
          <div className="table-wrap card desktop-only">
            <table>
              <caption className="sr">Trips</caption>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Driver</th>
                  <th>Guest</th>
                  <th>Going to</th>
                  <th>Fare</th>
                  <th>Expenses</th>
                  {role === 'admin' ? <th>Savings</th> : null}
                  <th> </th>
                </tr>
              </thead>
              <tbody>
                {trips.map((trip) => (
                  <tr key={trip.id}>
                    <td>{formatDay(trip.date)}</td>
                    <td>{driverName(ledger, trip.driverId)}</td>
                    <td>
                      <button type="button" className="linkish" onClick={() => setDraft(trip)}>
                        {trip.guest}
                      </button>
                    </td>
                    <td>{trip.destination}</td>
                    <td>{rupees(trip.fare)}</td>
                    <td>{rupees(tripExpenseTotal(ledger, trip.id))}</td>
                    {role === 'admin' ? <td>{rupees(tripSavings(ledger, trip))}</td> : null}
                    <td>
                      <button type="button" className="btn danger compact" onClick={() => setPendingDelete(trip)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="stack-list mobile-only">
            {trips.map((trip) => (
              <div key={trip.id} className="stack-row static">
                <button type="button" className="stack-main" onClick={() => setDraft(trip)}>
                  <strong>{trip.guest}</strong>
                  <small>
                    {formatDay(trip.date)} · {driverName(ledger, trip.driverId)} · {trip.destination}
                  </small>
                </button>
                <div className="stack-money">
                  <b>{rupees(trip.fare)}</b>
                  <small>
                    Expenses {rupees(tripExpenseTotal(ledger, trip.id))}
                    {role === 'admin' ? ` · Savings ${rupees(tripSavings(ledger, trip))}` : ''}
                  </small>
                  <button type="button" className="btn danger compact" onClick={() => setPendingDelete(trip)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
          {role === 'admin' ? (
            <section className="card roster">
              <h2>Every expense on {scopeLabel}</h2>
              {expenses.length === 0 ? (
                <Empty title="No expenses on this day" text="Open a trip to see its expenses, or wait for the driver to add them." />
              ) : (
                <>
                  <div className="table-wrap desktop-only">
                    <table>
                      <caption className="sr">Trip expenses for {scopeLabel}</caption>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Driver</th>
                          <th>Trip</th>
                          <th>Type</th>
                          <th>Remarks</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.map((expense) => {
                          const trip = ledger.trips.find((item) => item.id === expense.tripId)
                          return (
                            <tr key={expense.id}>
                              <td>{trip ? formatDay(trip.date) : '—'}</td>
                              <td>{trip ? driverName(ledger, trip.driverId) : '—'}</td>
                              <td>
                                {trip ? (
                                  <button type="button" className="linkish" onClick={() => setDraft(trip)}>
                                    {trip.guest} · {trip.destination}
                                  </button>
                                ) : (
                                  'Removed trip'
                                )}
                              </td>
                              <td>{expense.category}</td>
                              <td>{expense.remarks || '—'}</td>
                              <td>{rupees(expense.amount)}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="stack-list mobile-only">
                    {expenses.map((expense) => {
                      const trip = ledger.trips.find((item) => item.id === expense.tripId)
                      return (
                        <button
                          key={expense.id}
                          type="button"
                          className="stack-row"
                          onClick={() => trip && setDraft(trip)}
                        >
                          <div>
                            <strong>{expense.category}</strong>
                            <small>
                              {trip
                                ? `${formatDay(trip.date)} · ${driverName(ledger, trip.driverId)} · ${trip.guest}`
                                : 'Removed trip'}
                              {expense.remarks ? ` · ${expense.remarks}` : ''}
                            </small>
                          </div>
                          <div className="stack-money">
                            <b>{rupees(expense.amount)}</b>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          ) : null}
        </>
      )}

      {draft ? (
        <TripForm
          key={draft.id || 'new'}
          initial={draft}
          onClose={closeDraft}
          onSave={saveTrip}
          onDelete={deleteTrip}
          onSaveExpense={saveExpense}
          onDeleteExpense={deleteExpense}
          lockDriver={role === 'driver'}
        />
      ) : null}
    </div>
  )
}

function TripForm({
  initial,
  onClose,
  onSave,
  onDelete,
  onSaveExpense,
  onDeleteExpense,
  lockDriver,
}: {
  initial: Trip
  onClose: () => void
  onSave: (trip: Trip) => Promise<string>
  onDelete: (id: string) => Promise<void>
  onSaveExpense: (expense: Expense) => Promise<void>
  onDeleteExpense: (id: string) => Promise<void>
  lockDriver: boolean
}) {
  const { ledger } = useLedger()
  const [trip, setTrip] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [expenseDraft, setExpenseDraft] = useState<Expense | null>(null)
  const isNew = !trip.id
  const expenses = trip.id ? tripExpenses(ledger, trip.id) : []

  function patch(partial: Partial<Trip>) {
    setTrip((current) => ({ ...current, ...partial }))
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next: Trip = {
      ...trip,
      guest: trip.guest.trim(),
      destination: trip.destination.trim(),
      fare: Number(trip.fare),
    }
    const nextErrors = validateTrip(next)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    const saved = { ...next, fare: roundMoney(next.fare) }
    setSaving(true)
    setFormError('')
    try {
      const id = await onSave(saved)
      setTrip({ ...saved, id })
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not save the trip.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer onClose={onClose}>
      <form onSubmit={(event) => void onSubmit(event)}>
        <div className="drawer-body">
          <div className="drawer-head">
            <h2 id="drawer-title">{isNew && !trip.id ? 'Enter trip' : trip.guest || 'Trip'}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
          {formError ? <p className="form-error">{formError}</p> : null}
          {deleteError ? <p className="form-error">{deleteError}</p> : null}
          {lockDriver ? null : (
            <Field label="Driver" error={errors.driverId}>
              <select value={trip.driverId} onChange={(event) => patch({ driverId: event.target.value })}>
                <option value="">Choose driver</option>
                {ledger.drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Date" error={errors.date}>
            <input type="date" value={trip.date} onChange={(event) => patch({ date: event.target.value })} />
          </Field>
          <Field label="Guest name" error={errors.guest}>
            <input value={trip.guest} onChange={(event) => patch({ guest: event.target.value })} autoComplete="name" />
          </Field>
          <Field label="Going to" error={errors.destination}>
            <input
              value={trip.destination}
              onChange={(event) => patch({ destination: event.target.value })}
              placeholder="Omkareshwar"
            />
          </Field>
          <Field label="Fare" error={errors.fare}>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={trip.fare}
              onChange={(event) => patch({ fare: Number(event.target.value) })}
            />
          </Field>

          {trip.id ? (
            <section className="expense-block">
              <div className="expense-head">
                <h3>Trip expenses</h3>
                <button type="button" className="btn secondary" onClick={() => setExpenseDraft(blankExpense(trip.id))}>
                  Add expense
                </button>
              </div>
              {expenses.length === 0 ? (
                <p className="card-intro">Add CNG, petrol, diesel, toll, parking, or another expense for this trip.</p>
              ) : (
                <ul className="expense-list">
                  {expenses.map((expense) => (
                    <li key={expense.id}>
                      <button type="button" className="expense-row" onClick={() => setExpenseDraft(expense)}>
                        <span>
                          <strong>{expense.category}</strong>
                          <small>{expense.remarks || 'No remarks'}</small>
                        </span>
                        <b>{rupees(expense.amount)}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="trip-totals">
                <p>
                  <span>Trip expenses</span>
                  <b>{rupees(tripExpenseTotal(ledger, trip.id))}</b>
                </p>
                {lockDriver ? null : (
                  <p>
                    <span>Trip savings</span>
                    <b>{rupees(tripSavings(ledger, { ...trip, fare: Number.isFinite(trip.fare) ? trip.fare : 0 }))}</b>
                  </p>
                )}
              </div>
            </section>
          ) : (
            <p className="note">Save the trip first, then add expenses for it.</p>
          )}
        </div>
        {confirmDelete ? (
          <div className="drawer-foot confirm">
            <p>Remove this trip and its expenses?</p>
            <button type="button" className="btn secondary" onClick={() => setConfirmDelete(false)}>
              Keep
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                setDeleteError('')
                void onDelete(trip.id)
                  .then(onClose)
                  .catch((caught: unknown) => {
                    setDeleteError(caught instanceof Error ? caught.message : 'Could not delete the trip.')
                    setConfirmDelete(false)
                  })
              }}
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="drawer-foot">
            {trip.id ? (
              <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="foot-right">
              <button type="button" className="btn secondary" onClick={onClose}>
                {trip.id ? 'Done' : 'Cancel'}
              </button>
              <button type="submit" className="btn" disabled={saving}>
                Save trip
              </button>
            </div>
          </div>
        )}
      </form>
      {expenseDraft ? (
        <ExpenseForm
          initial={expenseDraft}
          onClose={() => setExpenseDraft(null)}
          onSave={onSaveExpense}
          onDelete={onDeleteExpense}
        />
      ) : null}
    </Drawer>
  )
}

function ExpenseForm({
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  initial: Expense
  onClose: () => void
  onSave: (expense: Expense) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [expense, setExpense] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const isNew = !expense.id

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    event.stopPropagation()
    const next = { ...expense, amount: Number(expense.amount), remarks: expense.remarks.trim() }
    const nextErrors = validateExpense(next)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSaving(true)
    setFormError('')
    try {
      await onSave({ ...next, amount: roundMoney(next.amount) })
      onClose()
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not save the expense.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="nested-sheet">
      <form onSubmit={(event) => void onSubmit(event)}>
        <div className="drawer-head">
          <h2>{isNew ? 'Add expense' : expense.category}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close expense">
            ×
          </button>
        </div>
        {formError ? <p className="form-error">{formError}</p> : null}
        <Field label="Expense type" error={errors.category}>
          <select
            value={expense.category}
            onChange={(event) => setExpense({ ...expense, category: event.target.value as ExpenseCategory })}
          >
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Amount" error={errors.amount}>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={expense.amount}
            onChange={(event) => setExpense({ ...expense, amount: Number(event.target.value) })}
          />
        </Field>
        <Field label="Remarks">
          <textarea
            value={expense.remarks}
            onChange={(event) => setExpense({ ...expense, remarks: event.target.value })}
            placeholder="Pump name, toll plaza, parking place, or other note"
          />
        </Field>
        <div className="nested-actions">
          {!isNew ? (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                void onDelete(expense.id).then(onClose)
              }}
            >
              Delete
            </button>
          ) : (
            <span />
          )}
          <div className="foot-right">
            <button type="button" className="btn secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              Save expense
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
