'use client'

import { useState } from 'react'
import { formatDay, formatFullDay, longDate, monthKey, monthLabel, rupees, shiftMonth, todayISO } from '@/lib/format'
import { daysInMonth, driverName, totalsFor, tripExpenseTotal, tripSavings, tripsInMonth, tripsOn } from '@/lib/model'
import { useLedger } from '@/lib/store'
import { Empty, PageHead } from '@/components/ui'

export function Dashboard({ onRecord }: { onRecord: () => void }) {
  const { ledger, ready, error } = useLedger()
  const [month, setMonth] = useState(monthKey())
  const [day, setDay] = useState(todayISO())
  const selectedTrips = day ? tripsOn(ledger, day) : tripsInMonth(ledger, month)
  const selectedTotals = totalsFor(ledger, selectedTrips)
  const monthTotals = totalsFor(ledger, tripsInMonth(ledger, month))
  const days = daysInMonth(ledger, month)
  const selectedTripIds = new Set(selectedTrips.map((trip) => trip.id))
  const selectedExpenses = ledger.expenses.filter((expense) => selectedTripIds.has(expense.tripId))
  const sortedTrips = [...selectedTrips].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  const scopeLabel = day ? formatFullDay(day) : monthLabel(month)

  function chooseDay(next: string) {
    setDay(next)
    if (next) setMonth(monthKey(next))
  }

  function chooseMonth(next: string) {
    setMonth(next)
    if (day && monthKey(day) !== next) setDay('')
  }

  return (
    <div className="wrap">
      <PageHead kicker={longDate()} title="Dashboard" lede="Filter by day to see that day’s trips, every expense, and the exact totals.">
        <button type="button" className="btn" onClick={onRecord}>
          Enter trip
        </button>
      </PageHead>
      {error ? <p className="form-error">{error}</p> : null}

      <section className="card filter-card">
        <div className="filter-bar">
          <label className="field compact">
            <span>Day</span>
            <input type="date" value={day} onChange={(event) => chooseDay(event.target.value)} />
          </label>
          <div className="filter-actions">
            <button type="button" className="btn secondary" onClick={() => chooseDay(todayISO())}>
              Today
            </button>
            <button type="button" className="btn secondary" onClick={() => setDay('')}>
              Whole month
            </button>
          </div>
        </div>
        <p className="card-intro">Showing {scopeLabel}.</p>
      </section>

      <section className="stats three" aria-label={scopeLabel}>
        <article className="stat">
          <span>{day ? 'Day earnings' : 'Month earnings'}</span>
          <b>{ready ? rupees(selectedTotals.earnings) : '—'}</b>
        </article>
        <article className="stat">
          <span>{day ? 'Day expenses' : 'Month expenses'}</span>
          <b>{ready ? rupees(selectedTotals.expenses) : '—'}</b>
        </article>
        <article className="stat">
          <span>{day ? 'Day savings' : 'Month savings'}</span>
          <b>{ready ? rupees(selectedTotals.savings) : '—'}</b>
        </article>
      </section>

      <section className="card month-card">
        <div className="month-bar">
          <h2>{monthLabel(month)}</h2>
          <div className="month-nav">
            <button type="button" className="btn secondary" onClick={() => chooseMonth(shiftMonth(month, -1))}>
              Previous
            </button>
            <button type="button" className="btn secondary" onClick={() => chooseMonth(shiftMonth(month, 1))}>
              Next
            </button>
          </div>
        </div>
        <div className="stats three tight">
          <article className="stat plain">
            <span>Month earnings</span>
            <b>{ready ? rupees(monthTotals.earnings) : '—'}</b>
          </article>
          <article className="stat plain">
            <span>Month expenses</span>
            <b>{ready ? rupees(monthTotals.expenses) : '—'}</b>
          </article>
          <article className="stat plain">
            <span>Month savings</span>
            <b>{ready ? rupees(monthTotals.savings) : '—'}</b>
          </article>
        </div>
      </section>

      <section className="card roster">
        <h2>Trips on {scopeLabel}</h2>
        {!ready ? (
          <Empty title="Opening the book" text="Loading trips from Supabase." />
        ) : sortedTrips.length === 0 ? (
          <Empty
            title={day ? 'No trips on this day' : 'No trips this month'}
            text={day ? 'Choose another day, or enter a trip.' : 'Choose another month, or enter a trip.'}
          />
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table>
                <caption className="sr">Trips for {scopeLabel}</caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Driver</th>
                    <th>Guest</th>
                    <th>Going to</th>
                    <th>Fare</th>
                    <th>Expenses</th>
                    <th>Savings</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTrips.map((trip) => (
                    <tr key={trip.id}>
                      <td>{formatDay(trip.date)}</td>
                      <td>{driverName(ledger, trip.driverId)}</td>
                      <td>{trip.guest}</td>
                      <td>{trip.destination}</td>
                      <td>{rupees(trip.fare)}</td>
                      <td>{rupees(tripExpenseTotal(ledger, trip.id))}</td>
                      <td>{rupees(tripSavings(ledger, trip))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="stack-list mobile-only">
              {sortedTrips.map((trip) => (
                <article key={trip.id} className="stack-row static">
                  <div>
                    <strong>{trip.guest}</strong>
                    <small>
                      {formatDay(trip.date)} · {driverName(ledger, trip.driverId)} · {trip.destination}
                    </small>
                  </div>
                  <div className="stack-money">
                    <b>{rupees(tripSavings(ledger, trip))}</b>
                    <small>
                      {rupees(trip.fare)} fare · {rupees(tripExpenseTotal(ledger, trip.id))} expenses
                    </small>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="card roster">
        <h2>Every expense on {scopeLabel}</h2>
        {!ready ? (
          <Empty title="Opening the book" text="Loading expenses from Supabase." />
        ) : selectedExpenses.length === 0 ? (
          <Empty
            title={day ? 'No expenses on this day' : 'No expenses this month'}
            text="When a driver adds CNG, toll, parking, or another expense, it will show here."
          />
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table>
                <caption className="sr">Expenses for {scopeLabel}</caption>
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
                  {selectedExpenses.map((expense) => {
                    const trip = ledger.trips.find((item) => item.id === expense.tripId)
                    return (
                      <tr key={expense.id}>
                        <td>{trip ? formatDay(trip.date) : '—'}</td>
                        <td>{trip ? driverName(ledger, trip.driverId) : '—'}</td>
                        <td>{trip ? `${trip.guest} · ${trip.destination}` : 'Removed trip'}</td>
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
              {selectedExpenses.map((expense) => {
                const trip = ledger.trips.find((item) => item.id === expense.tripId)
                return (
                  <article key={expense.id} className="stack-row static">
                    <div>
                      <strong>{expense.category}</strong>
                      <small>
                        {trip ? `${formatDay(trip.date)} · ${driverName(ledger, trip.driverId)} · ${trip.guest}` : 'Removed trip'}
                        {expense.remarks ? ` · ${expense.remarks}` : ''}
                      </small>
                    </div>
                    <div className="stack-money">
                      <b>{rupees(expense.amount)}</b>
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        )}
      </section>

      <section className="card roster">
        <h2>Day by day</h2>
        {!ready ? (
          <Empty title="Opening the book" text="Loading trips from Supabase." />
        ) : days.length === 0 ? (
          <Empty title="No trips this month" text="Enter a trip to see earnings, expenses, and savings." />
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table>
                <caption className="sr">Daily totals for {monthLabel(month)}</caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Trips</th>
                    <th>Earnings</th>
                    <th>Expenses</th>
                    <th>Savings</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((item) => (
                    <tr key={item.date} className={item.date === day ? 'selected' : undefined}>
                      <td>
                        <button type="button" className="linkish" onClick={() => chooseDay(item.date)}>
                          {formatDay(item.date)}
                        </button>
                      </td>
                      <td>{item.trips}</td>
                      <td>{rupees(item.earnings)}</td>
                      <td>{rupees(item.expenses)}</td>
                      <td>{rupees(item.savings)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="stack-list mobile-only">
              {days.map((item) => (
                <button
                  key={item.date}
                  type="button"
                  className={`stack-row${item.date === day ? ' selected' : ''}`}
                  onClick={() => chooseDay(item.date)}
                >
                  <div>
                    <strong>{formatDay(item.date)}</strong>
                    <small>
                      {item.trips} {item.trips === 1 ? 'trip' : 'trips'}
                    </small>
                  </div>
                  <div className="stack-money">
                    <b>{rupees(item.savings)}</b>
                    <small>
                      {rupees(item.earnings)} in · {rupees(item.expenses)} expenses
                    </small>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
