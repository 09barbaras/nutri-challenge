import { useId } from 'react'
import { useTranslation } from 'react-i18next'

// Focusable but inert until the feature behind it exists (e.g. Personal
// page, request history). A styled tooltip shows on hover and on keyboard
// focus, and screen readers get it as the button's description.
// `className` places the wrapper; `buttonClassName` styles the button.
// Other props (e.g. aria-label for an icon) go to the button.
function ComingSoonButton({
  className = '',
  buttonClassName,
  children,
  ...props
}) {
  const { t } = useTranslation()
  const tooltipId = useId()

  return (
    <span className={`group relative ${className}`}>
      <button
        type="button"
        aria-disabled="true"
        aria-describedby={tooltipId}
        className={`cursor-not-allowed ${buttonClassName}`}
        {...props}
      >
        {children}
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-card bg-ink px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        {t('common.comingSoon')}
      </span>
    </span>
  )
}

export default ComingSoonButton
