import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getNutritionists } from '../api/nutritionists.js'
import { queryKeys } from './keys'

// One page of a search ({ nutritionists, meta }). keepPreviousData: during
// a new search the old results stay (isPlaceholderData) instead of the
// skeletons coming back.
export default function useNutritionists(search) {
  return useQuery({
    queryKey: queryKeys.nutritionists(search),
    queryFn: () => getNutritionists(search),
    placeholderData: keepPreviousData,
  })
}
