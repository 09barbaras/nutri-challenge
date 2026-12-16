import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API_URL,
  getAppointmentRequests,
  getNutritionistPicker,
  getNutritionists,
} from '../client.js'
import {
  nutritionistRequests,
  nutritionists,
  onePage,
  pickerNutritionists,
  server,
} from '../../test/server.js'

describe('getNutritionists', () => {
  it('returns the nutritionists from the API', async () => {
    await expect(getNutritionists()).resolves.toEqual({
      nutritionists,
      meta: onePage(2),
    })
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

  it('sends ?page= from page 2 on, next to ?q=', async () => {
    let search
    server.use(
      http.get(`${API_URL}/api/v1/nutritionists`, ({ request }) => {
        search = new URL(request.url).search
        return HttpResponse.json({ nutritionists: [] })
      }),
    )

    await getNutritionists({ q: 'follow', page: 2 })
    expect(search).toBe('?q=follow&page=2')

    await getNutritionists({ q: '', page: 1 })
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

describe('getNutritionistPicker', () => {
  it('returns every nutritionist with their pending count', async () => {
    await expect(getNutritionistPicker()).resolves.toEqual(pickerNutritionists)
  })

  it('throws when the API fails', async () => {
    server.use(
      http.get(
        `${API_URL}/api/v1/nutritionists/picker`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    )

    await expect(getNutritionistPicker()).rejects.toThrow(
      'GET /api/v1/nutritionists/picker failed with 500',
    )
  })
})

describe('getAppointmentRequests', () => {
  const url = `${API_URL}/api/v1/appointment_requests`

  it("returns the nutritionist's pending requests with the page meta", async () => {
    await expect(getAppointmentRequests(1)).resolves.toEqual(
      nutritionistRequests,
    )
  })

  it('sends ?page= from page 2 on', async () => {
    const searches = []
    server.use(
      http.get(url, ({ request }) => {
        searches.push(new URL(request.url).search)
        return HttpResponse.json(nutritionistRequests)
      }),
    )

    await getAppointmentRequests(1, { page: 2 })
    await getAppointmentRequests(1, { page: 1 })

    expect(searches).toEqual(['?page=2', ''])
  })

  it('acts as the nutritionist through the X-Nutritionist-Id header', async () => {
    const headers = []
    server.use(
      http.get(url, ({ request }) => {
        headers.push(request.headers.get('X-Nutritionist-Id'))
        return HttpResponse.json(nutritionistRequests)
      }),
    )

    await getAppointmentRequests(7)

    expect(headers).toEqual(['7'])
  })

  it('throws with the status for an unknown nutritionist', async () => {
    await expect(getAppointmentRequests(99)).rejects.toMatchObject({
      status: 401,
    })
  })

  it('throws when the API fails', async () => {
    server.use(http.get(url, () => new HttpResponse(null, { status: 500 })))

    await expect(getAppointmentRequests(1)).rejects.toThrow(
      'GET /api/v1/appointment_requests failed with 500',
    )
  })
})
