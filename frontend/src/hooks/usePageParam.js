import { useSearchParams } from 'react-router'
import { pageFrom, queryString, withPage } from '../utils/pageParam'

// The URL's ?page= (1 unless it's a plain page number), and `hrefFor(page)`:
// a link to the same URL at another page, its other params kept. Page 1
// leaves ?page= out.
export default function usePageParam() {
  const [searchParams] = useSearchParams()

  const hrefFor = (page) => ({
    search: queryString(withPage(searchParams, page)),
  })

  return { page: pageFrom(searchParams), hrefFor }
}
