import { X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

// The app's modal shell. Native <dialog> + showModal(): the browser blocks
// the page behind it, keeps focus inside and closes on Escape ("cancel").
// A click on the backdrop lands on the <dialog> itself (the content fills
// it), so that closes it too. Mount it only while open, so each opening
// starts fresh.
//
// `children({ close, titleId })` renders the content: put `titleId` on its
// heading (it names the dialog) and call `close` to close it from inside.
function Modal({ onClose, children }) {
  const { t } = useTranslation()
  // The <dialog> element, set once it's on the page.
  const [dialog, setDialog] = useState(null)
  const titleId = useId()

  // No cleanup: closing would fire "close" and, under StrictMode's double
  // effects, unmount the modal right after it opens. Removing the dialog
  // from the page is enough.
  useEffect(() => {
    if (dialog && !dialog.open) dialog.showModal()
  }, [dialog])

  // Every way out closes the <dialog> first (Escape does so natively):
  // that's what hands focus back to the button that opened it. Its "close"
  // event then tells the parent to unmount it.
  const close = () => dialog?.close()

  function handleClick(event) {
    if (event.target === event.currentTarget) close()
  }

  return (
    // The click handler only catches backdrop clicks; Escape is handled
    // natively by the dialog.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={setDialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleClick}
      className="m-auto w-full max-w-md rounded-card border-0 bg-surface p-0 text-ink shadow-lg backdrop:bg-ink/50"
    >
      <div className="relative p-6">
        <button
          type="button"
          aria-label={t('common.close')}
          onClick={close}
          className="absolute top-4 right-4 rounded-sm p-1 text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>

        {children({ close, titleId })}
      </div>
    </dialog>
  )
}

export default Modal
