export const LOGIN_DOMAIN = 'drivers.mahadevtravels.local'

export type Role = 'admin' | 'driver'

export function roleFromClaims(claims: unknown): Role | null {
  if (!claims || typeof claims !== 'object') return null
  const metadata = 'app_metadata' in claims ? claims.app_metadata : null
  if (!metadata || typeof metadata !== 'object' || !('role' in metadata)) return null
  const role = metadata.role
  return role === 'admin' || role === 'driver' ? role : null
}

export function driverLoginId(name: string) {
  return name.trim().replace(/\s+/g, ' ')
}

export function driverPassword(contactNumber: string) {
  return contactNumber.trim().replace(/\s+/g, '')
}

export function loginEmail(login: string) {
  const value = login.trim().toLowerCase()
  if (value.includes('@')) return value
  const local = value.replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '')
  return `${local}@${LOGIN_DOMAIN}`
}
