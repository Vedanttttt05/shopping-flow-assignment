import type { Product } from '../data/types'
import { formatINR } from '../lib/format'
import { getDiscountPercent } from '../lib/pricing'
import './ProductCard.css'

type Props = {
  product: Product
  onAdd: (product: Product) => void // opens the size/colour picker
}

export function ProductCard({ product, onAdd }: Props) {
  const discount = getDiscountPercent(product.price, product.mrp)

  return (
    <article className="card">
      <div className="card__media">
        {/* Empty alt: the name below already says what this is, so it isn't read twice */}
        <img className="card__image" src={product.image} alt="" width={600} height={600} loading="lazy" />
        {/* The sticker is visual only; the price line below tells screen readers the discount */}
        {discount > 0 && (
          <span className="card__sticker" aria-hidden="true">
            −{discount}%
          </span>
        )}
      </div>

      <div className="card__body">
        <p className="card__brand">{product.brand}</p>
        <h2 className="card__name">{product.name}</h2>
        <p className="card__prices">
          <span className="card__price">{formatINR(product.price)}</span>
          {discount > 0 && (
            <>
              <s className="card__mrp">
                <span className="visually-hidden">MRP </span>
                {formatINR(product.mrp)}
              </s>
              <span className="visually-hidden">, {discount}% off</span>
            </>
          )}
        </p>
      </div>

      <button type="button" className="btn btn--dark card__add" onClick={() => onAdd(product)}>
        Add to bag
        {/* Screen readers hear which product, since every card has this button */}
        <span className="visually-hidden">
          : {product.brand} {product.name}
        </span>
      </button>
    </article>
  )
}
