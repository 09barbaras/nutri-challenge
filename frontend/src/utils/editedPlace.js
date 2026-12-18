// The place a patient means when they edit the location box while it
// shows a label such as "Current location" (the label isn't a place).
//
// label: the text shown; next: the box's value after the edit; inputType:
// the input event's type ("insertText", "deleteContentBackward"…), which
// some browsers and synthetic events leave out.
//
// - A delete clears the box (by its input type, or without one when a
//   stretch of the label is all that's gone).
// - Text inserted into the label (typed or pasted before, inside or after
//   it) is kept on its own.
// - Anything else replaced the label (it was selected) and is kept.
export default function editedPlace(label, next, inputType = '') {
  if (inputType.startsWith('delete')) return ''

  const added = next.length - label.length
  if (added > 0) {
    if (!differsByStretch(next, label)) return next
    const start = sharedStart(next, label)
    return next.slice(start, start + added)
  }
  if (!inputType && added < 0 && differsByStretch(label, next)) return ''
  return next
}

// How many characters a and b share at the start.
function sharedStart(a, b) {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1
  return i
}

// Whether longer is shorter with one stretch of characters added.
function differsByStretch(longer, shorter) {
  const start = sharedStart(longer, shorter)
  const extra = longer.length - shorter.length
  return longer.slice(start + extra) === shorter.slice(start)
}
