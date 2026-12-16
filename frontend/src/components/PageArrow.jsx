import { Link } from 'react-router'

// A ‹ or › page arrow. `to` is the target page's location; null means
// there is no page that way, so it shows greyed out and can't be followed.
// `className` is the caller's box (size, border, rounding).
function PageArrow({ label, to, className, onClick, children }) {
  if (to === null) {
    return (
      <span
        aria-label={label}
        aria-disabled="true"
        className={`${className} text-placeholder`}
      >
        {children}
      </span>
    )
  }
  return (
    <Link
      to={to}
      aria-label={label}
      onClick={onClick}
      className={`${className} text-ink hover:bg-brand-tint hover:text-brand-text`}
    >
      {children}
    </Link>
  )
}

export default PageArrow
