import { Link } from 'react-router'

// Any URL without a route of its own lands here.
function NotFoundPage() {
  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold">Page not found</h1>
        <Link
          to="/"
          className="flex h-8 items-center rounded-card bg-accent-500 px-6 text-sm text-white"
        >
          Back to search
        </Link>
      </div>
    </div>
  )
}

export default NotFoundPage
