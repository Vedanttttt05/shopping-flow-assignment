import { useEffect, useRef } from 'react'
import type { Product } from '../data/types'
import { formatINR } from '../lib/format'
import { LIMIT_MESSAGE, MAX_QTY, MIN_QTY, useBagStore, type BagItem } from '../store/bagStore'
import { MinusIcon, PlusIcon, TrashIcon } from './icons'
import './BagLine.css'

type Props = {
  item: BagItem
  product: Product
  focusChange: boolean // true just after this line's size or colour was changed
  onChangeVariant: () => void // opens the picker, which the bag page owns
  onRemove: () => void // the page removes the line and moves focus
}

export function BagLine({ item, product, focusChange, onChangeVariant, onRemove }: Props) {
  const setQty = useBagStore((state) => state.setQty)
  const changeRef = useRef<HTMLButtonElement>(null)
  const fullName = `${product.brand} ${product.name}`

  // A new size gives this line a new key, so React draws it afresh and the
  // keyboard focus is lost. Put it back on the Change button the shopper used.
  useEffect(() => {
    if (focusChange) changeRef.current?.focus()
  }, [focusChange])

  return (
    <li className="line">
      {/* Empty alt: the name beside it says what it is */}
      <img className="line__image" src={product.image} alt="" width={88} height={88} />

      <div className="line__info">
        <p className="line__brand">{product.brand}</p>
        <h2 className="line__name">{product.name}</h2>

        <p className="line__variant">
          <span>
            {product.variantName}: <strong>{item.variant}</strong>
          </span>
          {/* Only worth offering when there is another option to pick */}
          {product.variants.length > 1 && (
            <button
              type="button"
              ref={changeRef}
              className="link-btn"
              aria-label={`Change ${product.variantName.toLowerCase()} of ${fullName}`}
              onClick={onChangeVariant}
            >
              Change
            </button>
          )}
        </p>

        <p className="line__prices">
          <span className="line__price">{formatINR(product.price)}</span>
          {product.mrp > product.price && (
            <s className="line__mrp">
              <span className="visually-hidden">MRP </span>
              {formatINR(product.mrp)}
            </s>
          )}
        </p>

        <div className="line__actions">
          <div className="stepper" role="group" aria-label={`Quantity of ${fullName}`}>
            <button
              type="button"
              className="stepper__btn"
              aria-label="Decrease quantity"
              disabled={item.qty <= MIN_QTY}
              onClick={() => setQty(item.productId, item.variant, item.qty - 1)}
            >
              <MinusIcon size={16} />
            </button>
            {/* aria-live reads out the new number after each tap */}
            <span className="stepper__value" aria-live="polite">
              {item.qty}
            </span>
            <button
              type="button"
              className="stepper__btn"
              aria-label="Increase quantity"
              disabled={item.qty >= MAX_QTY}
              onClick={() => setQty(item.productId, item.variant, item.qty + 1)}
            >
              <PlusIcon size={16} />
            </button>
          </div>

          <button
            type="button"
            className="icon-btn line__remove"
            aria-label={`Remove ${fullName}, ${item.variant}`}
            onClick={onRemove}
          >
            <TrashIcon />
          </button>
        </div>
        {item.qty >= MAX_QTY && <p className="line__note">{LIMIT_MESSAGE}</p>}
      </div>
    </li>
  )
}
