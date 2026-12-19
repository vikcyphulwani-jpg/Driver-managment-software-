export type ExpenseCategory = 'CNG' | 'Petrol' | 'Diesel' | 'Toll plaza' | 'Parking' | 'Other'
export type View = 'dashboard' | 'trips' | 'drivers'

export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['CNG', 'Petrol', 'Diesel', 'Toll plaza', 'Parking', 'Other']

export type Driver = {
  id: string
  name: string
  contactNumber: string
  login: string
}

export type Trip = {
  id: string
  date: string
  driverId: string
  guest: string
  destination: string
  fare: number
}

export type Expense = {
  id: string
  tripId: string
  category: ExpenseCategory
  amount: number
  remarks: string
}

export type Ledger = {
  drivers: Driver[]
  trips: Trip[]
  expenses: Expense[]
}
