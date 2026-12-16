const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const formatMoney = (n: number) => money.format(n)
export const formatCompact = (n: number) => compact.format(n)
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const formatShortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })
