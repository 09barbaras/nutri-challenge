// A field's error message, found by its id through aria-describedby.
function FieldError({ id, message }) {
  if (!message) return null

  return (
    <p id={id} className="mt-1 text-xs text-red-700">
      {message}
    </p>
  )
}

export default FieldError
