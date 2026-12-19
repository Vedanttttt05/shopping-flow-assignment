import { useEffect, useRef, useState, type MouseEvent } from 'react'
import type { Product } from '../data/types'
import { formatINR } from '../lib/format'
import { CloseIcon } from './icons'
import './VariantPicker.css'

type Props = {
  product: Product
  initialVariant?: string // the current choice, when changing a variant from the bag
  confirmLabel: string // e.g. "Add to bag"
  onConfirm: (variant: string) => void
  onClose: () => void
}

// A size or colour picker in a native <dialog>: a bottom sheet on phones and a
// centred box on wider screens (see the CSS). Opening it with showModal() gives us,
// for free: focus kept inside, Escape to close, and the page behind made inert.
// The parent shows this only while picking, and removes it in onClose.
export function VariantPicker({ product, initialVariant, confirmLabel, onConfirm, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inStock = product.variants.filter((variant) => variant.inStock)
  // Start from the current variant, or the only one when there's just one to choose
  const [selected, setSelected] = useState<string | null>(
    initialVariant ?? (inStock.length === 1 ? inStock[0].label : null),
  )

  // Open as soon as the picker appears. The check matters in development, where
  // React runs effects twice and a second showModal() would throw.
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // close() fires the dialog's close event (so onClose runs) and puts
  // keyboard focus back on the button that opened the picker
  function close() {
    dialogRef.current?.close()
  }

  function confirm() {
    if (!selected) return
    onConfirm(selected)
    close()
  }

  // A click on the dimmed backdrop lands on the <dialog> itself, because the
  // content div fills the dialog; a click inside lands on the content
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) close()
  }

  const titleId = `picker-title-${product.id}`

  return (
    <dialog ref={dialogRef} className="picker" aria-labelledby={titleId} onClose={onClose} onClick={handleClick}>
      <div className="picker__content">
        <div className="picker__head">
          <div>
            <p className="picker__brand">{product.brand}</p>
            <h2 id={titleId} className="picker__name">
              {product.name}
            </h2>
            <p className="picker__price">{formatINR(product.price)}</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}>
            <CloseIcon />
          </button>
        </div>

        {/* Real radio buttons, styled as pills: arrow keys and screen readers work as expected */}
        <fieldset className="picker__options">
          <legend className="picker__legend">Select {product.variantName.toLowerCase()}</legend>
          <div className="picker__grid">
            {product.variants.map((variant) => (
              <label key={variant.label} className={variant.inStock ? 'option' : 'option option--out-of-stock'}>
                <input
                  type="radio"
                  className="option__input"
                  name="variant"
                  value={variant.label}
                  checked={selected === variant.label}
                  disabled={!variant.inStock}
                  onChange={() => setSelected(variant.label)}
                />
                <span className="option__label">
                  {variant.label}
                  {!variant.inStock && <span className="visually-hidden"> (out of stock)</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <button type="button" className="btn btn--accent btn--block" disabled={!selected} onClick={confirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
