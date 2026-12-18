// The app's filled button. primary is the orange call to action, secondary
// the darkest green (keeps white text readable), tint the soft green.
// `as={Link}` gives a link the same look; className adds width, padding or
// weight where a spot needs it.

const VARIANTS = {
  primary: 'bg-accent-500 text-white',
  secondary: 'bg-brand-text text-white',
  tint: 'bg-brand-tint text-brand-text',
}

const SIZES = {
  sm: 'h-8',
  md: 'h-11',
}

function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center rounded-card text-sm disabled:cursor-wait disabled:opacity-70',
    VARIANTS[variant],
    SIZES[size],
    className,
  ].join(' ')
  // A <button> defaults to type="submit"; make it say so when it means it.
  const type = Component === 'button' ? (props.type ?? 'button') : undefined

  return <Component {...props} type={type} className={classes} />
}

export default Button
