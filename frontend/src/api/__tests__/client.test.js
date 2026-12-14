import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_URL, getNutritionists } from '../client.js'
import { nutritionists, server } from '../../test/server.js'

describe('getNutritionists', () => {
  it('returns the nutritionists from the API', async () => {
    await expect(getNutritionists()).resolves.toEqual({ nutritionists })
  })

  it('sends a trimmed search term as ?q=', async () => {
    let q
    server.use(
      http.get(`${API_URL}/api/v1/nutritionists`, ({ request }) => {
        q = new URL(request.url).searchParams.get('q')
        return HttpResponse.json({ nutritionists: [] })
      }),
    )

    await getNutritionists({ q: '  joão ' })

    expect(q).toBe('joão')
  })

  it('leaves ?q= out when the term is blank', async () => {
    let search
    server.use(
      http.get(`${API_URL}/api/v1/nutritionists`, ({ request }) => {
        search = new URL(request.url).search
        return HttpResponse.json({ nutritionists: [] })
      }),
    )

    await getNutritionists({ q: '   ' })

    expect(search).toBe('')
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
