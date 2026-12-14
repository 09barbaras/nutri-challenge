import { Heart } from 'lucide-react'

// The 60px logo row of mockup 1 at ~1000px. The search band below it
// belongs to the search page.
function Header() {
  return (
    <header className="bg-brand-500">
      <div className="mx-auto flex h-15 max-w-page items-center px-4">
        <span className="flex items-center gap-1.5 text-xl font-semibold text-white">
          <Heart aria-hidden="true" className="size-6" fill="currentColor" />
          Nutri
        </span>
      </div>
    </header>
  )
}

export default Header
