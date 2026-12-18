import { useState } from 'react'
import Modal from '../../../components/ui/Modal'
import RequestForm from './RequestForm'
import RequestSent from './RequestSent'

// A patient asks for an appointment with the service picked on the card,
// in the app's Modal shell: the form, then what was sent.

function AppointmentModal({ nutritionist, service, onClose }) {
  const [sent, setSent] = useState(null)

  return (
    <Modal onClose={onClose}>
      {({ close, titleId }) =>
        sent ? (
          <RequestSent
            nutritionist={nutritionist}
            service={service}
            sent={sent}
            titleId={titleId}
            onClose={close}
          />
        ) : (
          <RequestForm
            nutritionist={nutritionist}
            service={service}
            titleId={titleId}
            onSent={setSent}
          />
        )
      }
    </Modal>
  )
}

export default AppointmentModal
