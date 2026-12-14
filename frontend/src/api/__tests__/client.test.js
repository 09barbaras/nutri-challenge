import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_URL, getNutritionists } from '../client.js'
import { nutritionists, server } from '../../test/server.js'

describe('getNutritionists', () => {
  it('returns the nutritionists from the API', async () => {
    await expect(getNutritionists()).resolves.toEqual({ nutritionists })
  })

  it('throws when the API fails', async () => {
    server.use(
      http.get(
        `${API_URL}/api/v1/nutritionists`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    )

    await expect(getNutritionists()).rejects.toThrow(
      'GET /api/v1/nutritionists failed with 500',
    )
  })
})
