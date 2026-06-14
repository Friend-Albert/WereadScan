export const WEREAD_API_KEY_STORAGE_KEY = 'weread-api-key'

export interface WereadApiKeyStorageLike {
  getItem(key: string): string | null
  setItem?(key: string, value: string): void
}

export function readStoredWereadApiKey(storage?: WereadApiKeyStorageLike | null) {
  return storage?.getItem(WEREAD_API_KEY_STORAGE_KEY)?.trim() || ''
}

export function resolveWereadApiKey(
  apiKey?: string | null,
  storage?: WereadApiKeyStorageLike | null,
) {
  return apiKey?.trim() || readStoredWereadApiKey(storage)
}

export function maskWereadApiKey(apiKey?: string | null) {
  const normalized = apiKey?.trim()

  if (!normalized) {
    return ''
  }

  return `${normalized.slice(0, 4)}···`
}
