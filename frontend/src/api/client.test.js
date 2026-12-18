import { http, HttpResponse } from 'msw'
import { act } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '../i18n'
import {
  API_URL,
  createAppointmentRequest,
  getNutritionistPicker,
  getNutritionists,
} from './client.js'
import {
  braga,
  nutritionists,
  onePage,
  pickerNutritionists,
  server,
} from '../test/server.js'

describe('getNutritionists', () => {
  it('returns the nutritionists from the API', async () => {
    await expect(getNutritionists()).resolves.toEqual({
      nutritionists,
      meta: { ...onePage(2), origin: braga },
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

  it('sends a trimmed location as ?location=', async () => {
    let location
    server.use(
      http.get(`${API_URL}/api/v1/nutritionists`, ({ request }) => {
        location = new URL(request.url).searchParams.get('location')
        return HttpResponse.json({ nutritionists: [] })
      }),
    )

    await getNutritionists({ location: ' Lisboa  ' })

    expect(location).toBe('Lisboa')
  })

  it('sends a position as ?lat=&lng=', async () => {
    let search
    server.use(
      http.get(`${API_URL}/api/v1/nutritionists`, ({ request }) => {
        search = new URL(request.url).search
        return HttpResponse.json({ nutritionists: [] })
      }),
    )

    await getNutritionists({ position: { lat: 41.1579, lng: -8.6292 } })

    expect(search).toBe('?lat=41.1579&lng=-8.6292')
  })

  it('leaves ?location= out when the location is blank', async () => {
    let search
    server.use(
      http.get(`${API_URL}/api/v1/nutritionists`, ({ request }) => {
        search = new URL(request.url).search
        return HttpResponse.json({ nutritionists: [] })
      }),
    )

    await getNutritionists({ location: '  ' })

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

describe('Accept-Language', () => {
  afterEach(() => act(() => i18n.changeLanguage('en')))

  // Records the header of every request to the API.
  function recordLanguages() {
    const languages = []
    server.use(
      http.all(`${API_URL}/*`, ({ request }) => {
        languages.push(request.headers.get('Accept-Language'))
        // Enough of an answer for both calls below.
        return HttpResponse.json({
          nutritionists: [],
          appointment_request: {},
          replaced: null,
        })
      }),
    )
    return languages
  }

  const request = {
    serviceId: 1,
    startsAt: '2026-12-16T10:30:00+00:00',
    patient: { name: 'Rita', email: 'rita@example.com' },
  }

  it('asks the API for English by default', async () => {
    const languages = recordLanguages()

    await getNutritionists()
    await createAppointmentRequest(request)

    expect(languages).toEqual(['en', 'en'])
  })

  it('asks the API for the language the app is in', async () => {
    await act(() => i18n.changeLanguage('pt'))
    const languages = recordLanguages()

    await getNutritionists()
    await createAppointmentRequest(request)

    expect(languages).toEqual(['pt', 'pt'])
  })
})
