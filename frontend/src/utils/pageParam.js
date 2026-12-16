// The ?page= param, shared by the pages and the API client. Page 1 is the
// default, so it is always left out of the URL.

// ?page= as a page number; missing or invalid means 1.
export function pageFrom(searchParams) {
  const page = Number.parseInt(searchParams.get('page'), 10)
  return page >= 1 ? page : 1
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
