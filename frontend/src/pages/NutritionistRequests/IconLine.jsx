// One line after its icon: a request card's date or time, and the same
// details in the answer modal. `className` sets the text size.
function IconLine({ icon: Icon, className, children }) {
  return (
    <p className={`flex items-center gap-2 ${className}`}>
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0 text-brand-text"
        strokeWidth={1.5}
      />
      {children}
    </p>
  )
}

export default IconLine
