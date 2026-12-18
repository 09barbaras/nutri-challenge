import { renderHook, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_URL } from '../api/client.js'
import { queryWrapper } from '../test/render.jsx'
import { server } from '../test/server.js'
import useNutritionists from './useNutritionists'

const url = `${API_URL}/api/v1/nutritionists`

describe('useNutritionists', () => {
  it('loads the search and keeps its results while the next loads', async () => {
    server.use(
      http.get(url, async ({ request }) => {
        const q = new URL(request.url).searchParams.get('q')
        if (q === 'rui') await delay(50)
        return HttpResponse.json({ nutritionists: [], meta: { q } })
      }),
    )
    const { wrapper } = queryWrapper()
    const { result, rerender } = renderHook(
      ({ search }) => useNutritionists(search),
      { wrapper, initialProps: { search: { q: 'ana' } } },
    )
    await waitFor(() => expect(result.current.data?.meta.q).toBe('ana'))

    rerender({ search: { q: 'rui' } })

    expect(result.current.isPlaceholderData).toBe(true)
    expect(result.current.data.meta.q).toBe('ana')
    await waitFor(() => expect(result.current.data.meta.q).toBe('rui'))
  })
})
