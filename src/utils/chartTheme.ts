import type { Theme } from '@/types/market'

export function getTooltipStyle(theme: Theme) {
  const isDark = theme === 'dark'
  return {
    backgroundColor: isDark ? '#1e2535' : '#ffffff',
    borderColor: isDark ? 'rgba(56,189,248,0.25)' : 'rgba(0,0,0,0.12)',
    borderWidth: 1,
    textStyle: {
      color: isDark ? '#e2e8f0' : '#1a202c',
      fontSize: 11,
      fontFamily: 'JetBrains Mono',
    },
    extraCssText: `box-shadow: 0 4px 20px ${isDark ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.12)'};`,
  }
}

export function getAxisLabelColor(theme: Theme) {
  return theme === 'dark' ? '#475569' : '#94a3b8'
}

export function getSplitLineColor(theme: Theme) {
  return theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'
}

export function getAxisLineColor(theme: Theme): string {
  return theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'
}