// A labelled form field. The error sits outside the <label> so it doesn't
// become part of the field's name; aria-describedby links it instead.
function Field({ label, error, children }) {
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

export default Field
