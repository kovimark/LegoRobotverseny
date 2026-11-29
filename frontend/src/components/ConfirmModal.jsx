import React, { useEffect, useId, useState, useCallback } from 'react'

export default function ConfirmModal({
  open,
  isOpen,
  show,
  title = 'Megerősítés',
  children,
  message,
  confirmLabel,
  confirmText,
  cancelLabel,
  cancelText,
  confirmVariant = 'danger',
  requiredText = '',
  requiredTextLabel,
  requiredCheckboxLabel = '',
  busy,
  disabled,
  onConfirm,
  onClose,
  onCancel
}) {
  const isModalOpen = Boolean(open ?? isOpen ?? show)
  const actualBusy = Boolean(busy ?? disabled)
  const actualConfirmLabel = confirmLabel || confirmText || 'Megerősítés'
  const actualCancelLabel = cancelLabel || cancelText || 'Mégse'
  const content = children || (message ? <p className="mb-0">{message}</p> : null)

  const handleClose = useCallback(() => {
    if (onClose) onClose()
    else if (onCancel) onCancel()
  }, [onClose, onCancel])

  const titleId = useId()
  const descriptionId = useId()
  const [typedText, setTypedText] = useState('')
  const [checkboxChecked, setCheckboxChecked] = useState(false)

  useEffect(() => {
    if (!isModalOpen) return undefined
    setTypedText('')
    setCheckboxChecked(false)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !actualBusy) handleClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isModalOpen, actualBusy, handleClose])

  if (!isModalOpen) return null
  const isTextConfirmed = !requiredText || typedText === requiredText
  const isCheckboxConfirmed = !requiredCheckboxLabel || checkboxChecked
  const canConfirm = !actualBusy && isTextConfirmed && isCheckboxConfirmed

  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content shadow">
            <div className="modal-header">
              <h2 className="modal-title fs-5" id={titleId}>{title}</h2>
              <button type="button" className="btn-close" aria-label="Bezárás" disabled={actualBusy} onClick={handleClose} />
            </div>
            <div className="modal-body" id={descriptionId}>
              <div>{content}</div>
              {requiredText && (
                <div className="mt-3">
                  <label className="form-label" htmlFor={`${titleId}-confirmation`}>
                    {requiredTextLabel || <>A folytatáshoz írd be: <strong>{requiredText}</strong></>}
                  </label>
                  <input
                    id={`${titleId}-confirmation`}
                    className="form-control"
                    value={typedText}
                    autoFocus
                    autoComplete="off"
                    onChange={(event) => setTypedText(event.target.value)}
                  />
                </div>
              )}
              {requiredCheckboxLabel && (
                <div className="form-check mt-3">
                  <input
                    id={`${titleId}-checkbox-confirmation`}
                    className="form-check-input"
                    type="checkbox"
                    checked={checkboxChecked}
                    onChange={(event) => setCheckboxChecked(event.target.checked)}
                  />
                  <label className="form-check-label" htmlFor={`${titleId}-checkbox-confirmation`}>
                    {requiredCheckboxLabel}
                  </label>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" disabled={actualBusy} onClick={handleClose}>{actualCancelLabel}</button>
              <button type="button" className={`btn btn-${confirmVariant}`} disabled={!canConfirm} onClick={onConfirm}>
                {actualBusy ? 'Folyamatban...' : actualConfirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" onMouseDown={() => { if (!actualBusy) handleClose() }} />
    </>
  )
}
