export function fmtPrice(n: number, symbol: string): string {
  if (n == null || isNaN(n)) return '—'
  if (symbol === 'BTC' || symbol === 'ETH') return n.toFixed(2)
  if (n >= 100) return n.toFixed(2)
  return n.toFixed(4)
}

export function fmtPct(n: number): string {
  if (n == null || isNaN(n)) return '0.000%'
  const sign = n >= 0 ? '+' : ''
  return `${sign}${(n * 100).toFixed(3)}%`
}

export function fmtVolume(n: number): string {
  if (n == null || isNaN(n)) return '$0'
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`
  return `$${n.toFixed(0)}`
}

export function fmtTime(ts: number): string {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString('en-US', { hour12: false })
}

export function fmtMs(ts: number): string {
  if (!ts) return ''
  const d = new Date(ts)
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  const ms = String(d.getMilliseconds()).padStart(3, '0')
  return `${h}:${m}:${s}.${ms}`
}

export function sanitizeString(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input.replace(/[<>&"']/g, c => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;'
  }[c] ?? c)).slice(0, 500)
}

export function sanitizeNumber(input: unknown, fallback = 0): number {
  const n = Number(input)
  if (isNaN(n) || !isFinite(n)) return fallback
  return n
}
