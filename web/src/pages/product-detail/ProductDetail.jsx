import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import ProductCard from '../../components/product-card/ProductCard'
import {
  useGetProductQuery,
  useGetProductsQuery,
} from '../../redux/services/public.service'
import { addToCart } from '../../redux/slices/cart.slice'
import {
  IMAGE_PLACEHOLDER,
  formatPrice,
  handleImageError,
} from '../../utils/products'

const ProductDetail = () => {
  const { id } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [quantityForId, setQuantityForId] = useState(id)

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetProductQuery(id)

  const product = data?.result
  const stock = Number(product?.stock) || 0
  const outOfStock = stock <= 0
  const maxQuantity = Math.max(1, stock)
  const effectiveQuantity = Math.min(Math.max(1, quantity), maxQuantity)

  // Reset the selector when navigating to a different product.
  if (quantityForId !== id) {
    setQuantityForId(id)
    setQuantity(1)
  }

  const relatedQuery = useGetProductsQuery(
    { category: product?.category, limit: 5 },
    { skip: !product?.category },
  )
  const related = (relatedQuery.data?.result ?? [])
    .filter((item) => item.id !== product?.id)
    .slice(0, 4)

  const decrease = () => setQuantity((value) => Math.max(1, value - 1))
  const increase = () =>
    setQuantity((value) => Math.min(maxQuantity, value + 1))

  const handleQuantityChange = (event) => {
    const next = Number.parseInt(event.target.value, 10)
    if (!Number.isFinite(next)) return
    setQuantity(Math.max(1, Math.min(maxQuantity, next)))
  }

  const handleAddToCart = () => {
    if (!product || outOfStock) return
    dispatch(addToCart({ ...product, qty: effectiveQuantity }))
    toast.success(`${effectiveQuantity} × ${product.name} added to cart`)
  }

  const handleRelatedAdd = (item) => {
    dispatch(addToCart({ ...item, qty: 1 }))
    toast.success(`${item.name} added to cart`)
  }

  if (isLoading) {
    return (
      <main className="container py-5">
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading product...</span>
        </div>
      </main>
    )
  }

  if (isError) {
    const notFound = error?.status === 404
    return (
      <main className="container py-5">
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <span>
            {notFound
              ? 'This product could not be found.'
              : error?.data?.message || 'Unable to load this product.'}
          </span>
          <div className="d-flex gap-2">
            {!notFound && (
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
                Retry
              </button>
            )}
            <Link className="btn btn-sm btn-outline-secondary" to="/">
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (!product) return null

  const attributes = [
    { label: 'Brand', value: product.brand },
    { label: 'Category', value: product.category },
    { label: 'Material', value: product.material },
    { label: 'Size', value: product.size },
    { label: 'Color', value: product.color },
    { label: 'Gender', value: product.gender },
  ].filter((item) => item.value)

  return (
    <main className="container py-4 py-md-5">
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item">
            <Link to="/">Home</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="row g-4 g-lg-5">
        <div className="col-12 col-lg-6">
          <div className="product-detail__media shadow-sm">
            <img
              src={product.images || IMAGE_PLACEHOLDER}
              alt={product.name}
              className="img-fluid"
              onError={handleImageError}
            />
          </div>
        </div>

        <div className="col-12 col-lg-6">
          {product.brand && (
            <p className="text-uppercase text-muted small fw-semibold mb-1">
              {product.brand}
            </p>
          )}
          <h1 className="h3 mb-2">{product.name}</h1>
          <p className="fs-4 fw-bold text-primary mb-3">{formatPrice(product.price)}</p>

          <p className="text-muted">
            {product.category
              ? `Explore this ${product.category.toLowerCase()} piece`
              : 'Product details'}
            {product.material ? ` crafted in ${product.material}` : ''}
            {product.size ? `, available in size ${product.size}` : ''}.
          </p>

          <div className="mb-3">
            {outOfStock ? (
              <span className="badge bg-danger-subtle text-danger-emphasis">
                Out of stock
              </span>
            ) : (
              <span className="badge bg-success-subtle text-success-emphasis">
                {stock} in stock
              </span>
            )}
          </div>

          <dl className="row small mb-4">
            {attributes.map((item) => (
              <div className="col-6 mb-2" key={item.label}>
                <dt className="text-muted fw-normal mb-0">{item.label}</dt>
                <dd className="mb-0 text-capitalize">{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="d-flex flex-column flex-sm-row align-items-sm-end gap-3 mb-4">
            <div>
              <label className="form-label small text-muted mb-1" htmlFor="quantity">
                Quantity
              </label>
              <div className="input-group" style={{ maxWidth: 160 }}>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={decrease}
                  disabled={outOfStock || effectiveQuantity <= 1}
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <input
                  id="quantity"
                  type="number"
                  className="form-control text-center"
                  value={effectiveQuantity}
                  min={1}
                  max={maxQuantity}
                  onChange={handleQuantityChange}
                  disabled={outOfStock}
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={increase}
                  disabled={outOfStock || effectiveQuantity >= maxQuantity}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddToCart}
                disabled={outOfStock}
              >
                Add to Cart
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => navigate('/cart')}
              >
                View Cart
              </button>
            </div>
          </div>

          <Link to="/" className="link-secondary small">
            &larr; Back to Home
          </Link>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-5">
          <h2 className="h5 mb-3">Related Products</h2>
          <div className="row g-3 g-md-4">
            {related.map((item) => (
              <div className="col-12 col-sm-6 col-lg-3" key={item.id}>
                <ProductCard product={item} onAddToCart={handleRelatedAdd} />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default ProductDetail
