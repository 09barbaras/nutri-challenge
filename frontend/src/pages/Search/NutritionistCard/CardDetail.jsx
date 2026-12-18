// One labelled row of the service details. The label is for screen
// readers; sighted users get the icon.
function CardDetail({ label, icon: Icon, className = '', children }) {
  return (
    <div className={`flex gap-2 ${className}`}>
      <dt className="sr-only">{label}</dt>
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-brand-500"
        strokeWidth={1.5}
      />
      <dd>{children}</dd>
    </div>
  )
}

export default CardDetail
