export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export async function apiGet(path) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`GET ${path} failed with ${response.status}`)
  }
  return response.json()
}

// Returns the whole body ({ nutritionists }); origin and meta join it later.
export function getNutritionists() {
  return apiGet('/api/v1/nutritionists')
}
