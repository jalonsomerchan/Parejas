export function restore<T>(name: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem('parejas2-' + name) ?? 'null') ?? fallback
    )
  } catch {
    return fallback
  }
}
export function save(name: string, value: unknown) {
  try {
    localStorage.setItem('parejas2-' + name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
