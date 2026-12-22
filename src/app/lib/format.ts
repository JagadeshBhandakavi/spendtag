export function percent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`
}
