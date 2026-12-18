import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { queryWrapper } from '../test/render.jsx'
import { pickerNutritionists } from '../test/server.js'
import useNutritionistPicker from './useNutritionistPicker'

describe('useNutritionistPicker', () => {
  it('loads every nutritionist with their pending count', async () => {
    const { wrapper } = queryWrapper()
    const { result } = renderHook(() => useNutritionistPicker(), { wrapper })

    await waitFor(() =>
      expect(result.current.data).toEqual(pickerNutritionists),
    )
  })
})
