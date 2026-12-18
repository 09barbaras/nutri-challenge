// The ?page= param, shared by usePageParam, searchFrom and the API
// client. Page 1 is the default, so it is always left out of the URL.

// Only a whole number from 1 up, written plainly ("2", not "02" or "2abc").
const PAGE_NUMBER = /^[1-9]\d*$/

// ?page= as a page number; missing or anything else means 1.
export function pageFrom(searchParams) {
  const value = searchParams.get('page') ?? ''
  return PAGE_NUMBER.test(value) ? Number(value) : 1
}

// A copy of `params` at `page`; page 1 leaves ?page= out.
export function withPage(params, page) {
  const next = new URLSearchParams(params)
  if (page > 1) next.set('page', page)
  else next.delete('page')
  return next
}

// "?a=1&b=2", or "" when there is nothing to send.
export function queryString(params) {
  return params.size ? `?${params}` : ''
}
