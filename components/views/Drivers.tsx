'use client'

import { useState, type FormEvent } from 'react'
import { createDriverAccount, resetDriverPassword } from '@/lib/accounts'
import { blankDriver, validateDriver } from '@/lib/model'
import { useLedger } from '@/lib/store'
import type { Driver } from '@/lib/types'
import { Drawer, Empty, Field, PageHead } from '@/components/ui'

export function Drivers() {
  const { ledger, ready, error, saveDriver, deleteDriver } = useLedger()
  const [draft, setDraft] = useState<Driver | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Driver | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const drivers = [...ledger.drivers].sort((a, b) => a.name.localeCompare(b.name))

  async function confirmRemove() {
    if (!pendingDelete) return
    setDeleteError('')
    try {
      await deleteDriver(pendingDelete.id)
      setPendingDelete(null)
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : 'Could not delete the driver.')
    }
  }

  return (
    <div className="wrap">
      <PageHead
        kicker="Drivers"
        title="Drivers"
        lede="Add a driver with name and contact number. The name is the login, and the contact number is the password."
      >
        <button type="button" className="btn" onClick={() => setDraft(blankDriver())}>
          Add driver
        </button>
      </PageHead>

      {error ? <p className="form-error">{error}</p> : null}
      {deleteError ? <p className="form-error">{deleteError}</p> : null}
      {pendingDelete ? (
        <div className="card confirm-card">
          <p>Delete {pendingDelete.name}, their login, and all of their trips and expenses?</p>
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

      {!ready ? (
        <div className="card">
          <Empty title="Opening the book" text="Loading drivers from Supabase." />
        </div>
      ) : drivers.length === 0 ? (
        <div className="card">
          <Empty title="No drivers yet" text="Add a driver. They sign in with their name and contact number." />
        </div>
      ) : (
        <>
          <div className="table-wrap card desktop-only">
            <table>
              <caption className="sr">Drivers</caption>
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Contact</th>
                  <th>Login</th>
                  <th>Trips</th>
                  <th> </th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.id}>
                    <td>
                      <button type="button" className="linkish" onClick={() => setDraft(driver)}>
                        {driver.name}
                      </button>
                    </td>
                    <td>{driver.contactNumber}</td>
                    <td>{driver.login}</td>
                    <td>{ledger.trips.filter((trip) => trip.driverId === driver.id).length}</td>
                    <td>
                      <button type="button" className="btn danger compact" onClick={() => setPendingDelete(driver)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="stack-list mobile-only">
            {drivers.map((driver) => {
              const tripCount = ledger.trips.filter((trip) => trip.driverId === driver.id).length
              return (
                <div key={driver.id} className="stack-row static">
                  <button type="button" className="stack-main" onClick={() => setDraft(driver)}>
                    <strong>{driver.name}</strong>
                    <small>
                      {driver.login} · {driver.contactNumber} · {tripCount} {tripCount === 1 ? 'trip' : 'trips'}
                    </small>
                  </button>
                  <button type="button" className="btn danger compact" onClick={() => setPendingDelete(driver)}>
                    Delete
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}

      {draft ? (
        <DriverForm
          key={draft.id || 'new'}
          initial={draft}
          onClose={() => setDraft(null)}
          onSave={saveDriver}
          onDelete={deleteDriver}
        />
      ) : null}
    </div>
  )
}

function DriverForm({
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  initial: Driver
  onClose: () => void
  onSave: (driver: Driver) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const { ledger, refresh } = useLedger()
  const [driver, setDriver] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [credentials, setCredentials] = useState<{ login: string; password: string } | null>(null)
  const isNew = !driver.id
  const tripCount = ledger.trips.filter((trip) => trip.driverId === driver.id).length

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = { ...driver, name: driver.name.trim(), contactNumber: driver.contactNumber.trim() }
    const nextErrors = validateDriver(next)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSaving(true)
    setFormError('')
    try {
      if (isNew) {
        const created = await createDriverAccount({ name: next.name, contactNumber: next.contactNumber })
        await refresh()
        setCredentials(created)
      } else {
        await onSave(next)
        onClose()
      }
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not save the driver.')
    } finally {
      setSaving(false)
    }
  }

  async function onReset() {
    setSaving(true)
    setFormError('')
    try {
      setCredentials(await resetDriverPassword(driver.id))
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not reset the password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer onClose={onClose}>
      <form onSubmit={(event) => void onSubmit(event)}>
        <div className="drawer-body">
          <div className="drawer-head">
            <h2 id="drawer-title">{credentials ? 'Driver login' : isNew ? 'Add driver' : driver.name || 'Driver'}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
          {formError ? <p className="form-error">{formError}</p> : null}
          {deleteError ? <p className="form-error">{deleteError}</p> : null}
          {credentials ? (
            <div className="credentials">
              <p>Tell the driver to sign in with their name and contact number. They stay signed in until they tap Logout.</p>
              <p>
                <span>Login</span>
                <strong>{credentials.login}</strong>
              </p>
              <p>
                <span>Password</span>
                <strong>{credentials.password}</strong>
              </p>
            </div>
          ) : (
            <>
              <Field label="Driver name" error={errors.name}>
                <input
                  value={driver.name}
                  onChange={(event) => setDriver({ ...driver, name: event.target.value })}
                  autoComplete="name"
                />
              </Field>
              <Field label="Contact number" error={errors.contactNumber}>
                <input
                  value={driver.contactNumber}
                  onChange={(event) => setDriver({ ...driver, contactNumber: event.target.value })}
                  inputMode="tel"
                  autoComplete="tel"
                />
              </Field>
              {!isNew ? (
                <p className="note">
                  Login: <strong>{driver.login}</strong>
                </p>
              ) : null}
            </>
          )}
        </div>
        {credentials ? (
          <div className="drawer-foot">
            <span />
            <div className="foot-right">
              <button type="button" className="btn" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : confirmDelete ? (
          <div className="drawer-foot confirm">
            <p>
              Remove {driver.name || 'this driver'}, their login
              {tripCount > 0 ? `, and ${tripCount} ${tripCount === 1 ? 'trip' : 'trips'}` : ''}?
            </p>
            <button type="button" className="btn secondary" onClick={() => setConfirmDelete(false)}>
              Keep
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                setDeleteError('')
                void onDelete(driver.id)
                  .then(onClose)
                  .catch((caught: unknown) => {
                    setDeleteError(caught instanceof Error ? caught.message : 'Could not delete the driver.')
                    setConfirmDelete(false)
                  })
              }}
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="drawer-foot">
            {isNew ? (
              <span />
            ) : (
              <div className="foot-right">
                <button type="button" className="btn secondary" onClick={() => void onReset()} disabled={saving}>
                  Reset password
                </button>
                <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)}>
                  Delete
                </button>
              </div>
            )}
            <div className="foot-right">
              <button type="button" className="btn secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {isNew ? 'Save driver' : 'Save driver'}
              </button>
            </div>
          </div>
        )}
      </form>
    </Drawer>
  )
}
