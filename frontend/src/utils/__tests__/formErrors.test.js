import { describe, expect, it } from 'vitest'
import { ValidationError } from '../../api/client.js'
import i18n from '../../i18n'
import formErrors from '../formErrors'

const conflict = (message) => Object.assign(new Error(message), { status: 409 })

describe('formErrors', () => {
  it('has nothing to show without an error', () => {
    expect(formErrors(null, i18n.t)).toEqual({ fields: {}, general: null })
  })

  it('puts the label in front of a field fragment', () => {
    const error = new ValidationError({
      'patient.email': ['is invalid'],
      starts_at: ['must be on a weekday'],
    })

    expect(formErrors(error, i18n.t)).toEqual({
      fields: {
        'patient.email': 'Email is invalid',
        starts_at: 'Date and time must be on a weekday',
      },
      general: null,
    })
  })

  it('words the labels and its own messages with the given t', () => {
    const t = (key) => `[${key}]`
    const error = new ValidationError({
      'patient.name': ["can't be blank"],
      service_id: ['does not exist'],
    })

    expect(formErrors(error, t)).toEqual({
      fields: { 'patient.name': "[form.name] can't be blank" },
      general: '[form.serviceGone]',
    })
  })

  it('keeps a full sentence as it is and joins several messages', () => {
    const error = new ValidationError({
      'patient.name': ["can't be blank", 'is too long'],
      starts_at: ['This time is no longer available. Please pick another.'],
    })

    expect(formErrors(error, i18n.t).fields).toEqual({
      'patient.name': "Name can't be blank. Name is too long",
      starts_at: 'This time is no longer available. Please pick another.',
    })
  })

  it('shows a service error as a general message', () => {
    const error = new ValidationError({ service_id: ['must exist'] })

    expect(formErrors(error, i18n.t)).toEqual({
      fields: {},
      general: 'This service is no longer available.',
    })
  })

  it("shows the API's sentence on a 409", () => {
    const error = conflict('You already asked for this time.')

    expect(formErrors(error, i18n.t)).toEqual({
      fields: {},
      general: 'You already asked for this time.',
    })
  })

  it('shows a generic message for anything else', () => {
    expect(formErrors(new Error('POST failed with 500'), i18n.t)).toEqual({
      fields: {},
      general: 'Something went wrong. Please try again.',
    })
  })
})
