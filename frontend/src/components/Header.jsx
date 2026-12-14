import { Heart } from 'lucide-react'

// Heights match mockup 1 scaled to ~1000px: 60px logo row, 122px band.
// The band stays empty until its controls arrive (F1.6, F1.8, F1.9).
function Header() {
  return (
    <header>
      <div className="bg-brand-500">
        <div className="mx-auto flex h-15 max-w-page items-center px-4">
          <span className="flex items-center gap-1.5 text-xl font-semibold text-white">
            <Heart aria-hidden="true" className="size-6" fill="currentColor" />
            Nutri
          </span>
        </div>
      </div>
      <div className="h-30.5 bg-brand-600" />
    </header>
  )
}

export default Header
