import { describe, expect, it } from 'vitest'
import editedPlace from './editedPlace'

const LABEL = 'Current location'

describe('editedPlace', () => {
  it('keeps only what was typed after the label', () => {
    expect(editedPlace(LABEL, `${LABEL}P`, 'insertText')).toBe('P')
  })

  it('keeps only what was typed before the label', () => {
    expect(editedPlace(LABEL, `P${LABEL}`, 'insertText')).toBe('P')
  })

  it('keeps only what was typed inside the label', () => {
    expect(editedPlace(LABEL, 'CurrentP location', 'insertText')).toBe('P')
  })

  it('keeps only a pasted place', () => {
    expect(editedPlace(LABEL, `${LABEL}Porto`, 'insertFromPaste')).toBe('Porto')
  })

  it('clears on any delete', () => {
    expect(editedPlace(LABEL, 'Current locatio', 'deleteContentBackward')).toBe(
      '',
    )
    expect(editedPlace(LABEL, 'urrent location', 'deleteContentForward')).toBe(
      '',
    )
    expect(editedPlace(LABEL, '', 'deleteByCut')).toBe('')
  })

  it('keeps what replaced the selected label', () => {
    expect(editedPlace(LABEL, 'C', 'insertText')).toBe('C')
    expect(editedPlace(LABEL, 'Porto', 'insertReplacementText')).toBe('Porto')
  })

  describe('when the browser gives no input type', () => {
    it('keeps a new value', () => {
      expect(editedPlace(LABEL, 'Porto')).toBe('Porto')
    })

    it('keeps only what was typed into the label', () => {
      expect(editedPlace(LABEL, `${LABEL}P`)).toBe('P')
    })

    it('clears when part of the label was deleted', () => {
      expect(editedPlace(LABEL, 'Current locatio')).toBe('')
      expect(editedPlace(LABEL, 'Current ')).toBe('')
      expect(editedPlace(LABEL, 'Curlocation')).toBe('')
    })
  })
})
