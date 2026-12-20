'use server'

import { driverLoginId, driverPassword, loginEmail, roleFromClaims } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

async function requireAdmin() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || roleFromClaims(data?.claims) !== 'admin') {
    throw new Error('Only the owner can manage driver logins.')
  }
}

function credentialsFromDriver(name: string, contactNumber: string) {
  const login = driverLoginId(name)
  const password = driverPassword(contactNumber)
  if (!login) throw new Error('Enter the driver name.')
  if (password.length < 6) throw new Error('Enter a contact number with at least 6 digits.')
  if (!loginEmail(login).split('@')[0]) throw new Error('Enter a driver name with letters or numbers.')
  return { login, password }
}

async function assertLoginFree(login: string, ignoreDriverId?: string) {
  const admin = createAdminClient()
  const existing = await admin.from('drivers').select('id, login')
  if (existing.error) throw new Error(existing.error.message)
  const taken = (existing.data ?? []).some((row) => {
    if (ignoreDriverId && String(row.id) === ignoreDriverId) return false
    return loginEmail(String(row.login)) === loginEmail(login)
  })
  if (taken) throw new Error('A driver with this name already has a login.')
}

export async function createDriverAccount(input: { name: string; contactNumber: string }) {
  await requireAdmin()
  const name = input.name.trim()
  const contactNumber = input.contactNumber.trim()
  if (!name || !contactNumber) throw new Error('Enter the driver name and contact number.')

  const { login, password } = credentialsFromDriver(name, contactNumber)
  await assertLoginFree(login)

  const admin = createAdminClient()
  const created = await admin.auth.admin.createUser({
    email: loginEmail(login),
    password,
    email_confirm: true,
    app_metadata: { role: 'driver' },
  })
  if (created.error || !created.data.user) {
    throw new Error(created.error?.message ?? 'Could not create the driver login.')
  }

  const inserted = await admin
    .from('drivers')
    .insert({
      auth_user_id: created.data.user.id,
      name,
      contact_number: contactNumber,
      login,
    })
    .select('id')
    .single()

  if (inserted.error || !inserted.data) {
    await admin.auth.admin.deleteUser(created.data.user.id)
    throw new Error(inserted.error?.message ?? 'Could not save the driver.')
  }

  const updated = await admin.auth.admin.updateUserById(created.data.user.id, {
    app_metadata: { role: 'driver', driver_id: String(inserted.data.id) },
  })
  if (updated.error) throw new Error(updated.error.message)

  return {
    id: String(inserted.data.id),
    name,
    contactNumber,
    login,
    password,
  }
}

export async function updateDriverAccount(input: { id: string; name: string; contactNumber: string }) {
  await requireAdmin()
  const name = input.name.trim()
  const contactNumber = input.contactNumber.trim()
  if (!name || !contactNumber) throw new Error('Enter the driver name and contact number.')

  const { login, password } = credentialsFromDriver(name, contactNumber)
  await assertLoginFree(login, input.id)

  const admin = createAdminClient()
  const driver = await admin.from('drivers').select('auth_user_id').eq('id', input.id).maybeSingle()
  if (driver.error) throw new Error(driver.error.message)
  if (!driver.data?.auth_user_id) throw new Error('This driver has no login yet.')

  const authUpdated = await admin.auth.admin.updateUserById(driver.data.auth_user_id, {
    email: loginEmail(login),
    password,
    email_confirm: true,
  })
  if (authUpdated.error) throw new Error(authUpdated.error.message)

  const saved = await admin
    .from('drivers')
    .update({ name, contact_number: contactNumber, login })
    .eq('id', input.id)
  if (saved.error) throw new Error(saved.error.message)
  return { login }
}

export async function resetDriverPassword(driverId: string) {
  await requireAdmin()
  const admin = createAdminClient()
  const driver = await admin
    .from('drivers')
    .select('auth_user_id, login, contact_number')
    .eq('id', driverId)
    .maybeSingle()
  if (driver.error) throw new Error(driver.error.message)
  if (!driver.data?.auth_user_id) throw new Error('This driver has no login yet.')

  const password = driverPassword(String(driver.data.contact_number))
  const updated = await admin.auth.admin.updateUserById(driver.data.auth_user_id, { password })
  if (updated.error) throw new Error(updated.error.message)
  return { login: driver.data.login as string, password }
}

export async function removeDriverAccount(driverId: string) {
  await requireAdmin()
  const admin = createAdminClient()
  const driver = await admin.from('drivers').select('auth_user_id').eq('id', driverId).maybeSingle()
  if (driver.error) throw new Error(driver.error.message)
  if (!driver.data) throw new Error('This driver is already removed.')

  const trips = await admin.from('trips').delete().eq('driver_id', driverId)
  if (trips.error) throw new Error(trips.error.message)

  const removed = await admin.from('drivers').delete().eq('id', driverId)
  if (removed.error) throw new Error(removed.error.message)
  if (driver.data.auth_user_id) {
    const deleted = await admin.auth.admin.deleteUser(driver.data.auth_user_id)
    if (deleted.error) throw new Error(deleted.error.message)
  }
}
