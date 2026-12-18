import { queryString, withPage } from '../utils/pageParam'
import { apiGet } from './client.js'

// Returns the whole body ({ nutritionists, meta }); origin joins it later.
// A blank q is left out, which lists everyone; so is page 1.
// position ({ lat, lng }, the crosshair) overrides location.
export function getNutritionists({
  q = '',
  location = '',
  position = null,
  page = 1,
} = {}) {
  const params = new URLSearchParams()
  const term = q.trim()
  if (term) params.set('q', term)
  const place = location.trim()
  if (place) params.set('location', place)
  if (position) {
    params.set('lat', position.lat)
    params.set('lng', position.lng)
  }
  return apiGet(`/api/v1/nutritionists${queryString(withPage(params, page))}`)
}

// The impersonation picker: every nutritionist by name, each with
// pending_count (their upcoming pending requests).
export async function getNutritionistPicker() {
  const { nutritionists } = await apiGet('/api/v1/nutritionists/picker')
  return nutritionists
}
