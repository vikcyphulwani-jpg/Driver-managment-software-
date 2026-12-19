export function toPaise(amount: number) {
  if (!Number.isFinite(amount)) return 0
  return Math.round(amount * 100)
}

export function isMoneyAmount(amount: number) {
  return Number.isFinite(amount) && amount >= 0 && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6
}

export function fromPaise(paise: number) {
  return paise / 100
}

export function roundMoney(amount: number) {
  return fromPaise(toPaise(amount))
}

export function sumMoney(amounts: number[]) {
  return fromPaise(amounts.reduce((sum, amount) => sum + toPaise(amount), 0))
}

export function subtractMoney(left: number, right: number) {
  return fromPaise(toPaise(left) - toPaise(right))
}
