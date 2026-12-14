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

// Returns the whole body ({ nutritionists, meta }); origin joins it later.
// A blank q is left out, which lists everyone; so is page 1.
export function getNutritionists({ q = '', page = 1 } = {}) {
  const params = new URLSearchParams()
  const term = q.trim()
  if (term) params.set('q', term)
  if (page > 1) params.set('page', page)
  const query = params.size ? `?${params}` : ''
  return apiGet(`/api/v1/nutritionists${query}`)
}
