import Modal from '../../../components/ui/Modal'
import AnswerRequest from './AnswerRequest'

// The nutritionist answers one pending request: who asked, for which
// service and when, then Reject or Accept. Accepting also rejects the
// pending requests that overlap it, so the modal warns how many first.
// On success the modal closes and `onAnswered({ key, count })` gets the
// toast's message key, so the page can show it in the current language.
// On failure the reason stays in the modal and `onFailed()` lets the page
// refresh its list (the request may be gone or already answered).

function AnswerRequestModal({ onClose, ...props }) {
  return (
    <Modal onClose={onClose}>
      {({ close, titleId }) => (
        <AnswerRequest {...props} titleId={titleId} close={close} />
      )}
    </Modal>
  )
}

export default AnswerRequestModal
