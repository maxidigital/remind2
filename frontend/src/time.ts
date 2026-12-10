import { currentLocale } from './i18n'

export function formatTime(input: string | number | Date): string {
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : ''
  }
  return date.toLocaleTimeString(currentLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
}
