// Shapes of the mock data in this folder

export type Category = 'Running' | 'Lifestyle' | 'Basketball' | 'Skate'

// One size option of a product (UK sizes)
export type Variant = {
  size: number
  inStock: boolean
}

export type Product = {
  id: string
  brand: string
  name: string
  category: Category
  image: string
  price: number // selling price, whole rupees
  mrp: number // maximum retail price before discount, whole rupees
  variants: Variant[]
}
