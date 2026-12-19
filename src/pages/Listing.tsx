import { ProductCard } from '../components/ProductCard'
import { products } from '../data'

export function Listing() {
  return (
    <>
      <h1>All sneakers</h1>
      <ul role="list">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </>
  )
}
