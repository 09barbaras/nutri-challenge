import { useQuery } from '@tanstack/react-query'
import { getNutritionistPicker } from '../api/nutritionists.js'
import { queryKeys } from './keys'

// Every nutritionist by name, each with their pending_count.
export default function useNutritionistPicker() {
  return useQuery({
    queryKey: queryKeys.nutritionistPicker(),
    queryFn: getNutritionistPicker,
  })
}
