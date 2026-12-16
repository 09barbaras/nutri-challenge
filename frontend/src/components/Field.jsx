// A labelled form field. The error sits outside the <label> so it doesn't
// become part of the field's name; aria-describedby links it instead.
export function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-xs text-ink">
        <span className="mb-1 block font-semibold">{label}</span>
        {children}
      </label>
      {error}
    </div>
  )
}

// A field's error message, found by its id through aria-describedby.
export function FieldError({ id, message }) {
  if (!message) return null

  return (
    <p id={id} className="mt-1 text-xs text-red-700">
      {message}
    </p>
  )
}
