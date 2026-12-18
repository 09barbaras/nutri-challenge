import { act } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '../i18n'
import { server } from '../test/server.js'
import { createAppointmentRequest } from './appointmentRequests.js'
import { API_URL } from './client.js'
import { getNutritionists } from './nutritionists.js'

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
