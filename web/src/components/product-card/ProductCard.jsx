import { Link } from 'react-router-dom'
import clsx from 'clsx'
import {
  IMAGE_PLACEHOLDER,
  formatPrice,
  handleImageError,
  productSummary,
} from '../../utils/products'

const ProductCard = ({ product, onAddToCart }) => {
  const outOfStock = Number(product.stock) <= 0

  return (
    <div className="card h-100 product-card shadow-sm border-0">
      <Link to={`/product/${product.id}`} className="text-decoration-none">
        <div className="product-card__media">
          <img
            src={product.images || IMAGE_PLACEHOLDER}
            alt={product.name}
            className="img-fluid"
            loading="lazy"
            onError={handleImageError}
          />
          {outOfStock && (
            <span className="badge bg-dark product-card__badge">Out of stock</span>
          )}
        </div>
      </Link>

      <div className="card-body d-flex flex-column">
        {product.brand && (
          <p className="text-uppercase text-muted small mb-1">{product.brand}</p>
        )}
        <h3 className="h6 card-title mb-1 text-truncate" title={product.name}>
          {product.name}
        </h3>
        <p className="small text-muted mb-2 text-truncate">
          {productSummary(product) || 'Product details'}
        </p>

        <div className="mt-auto">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <span className="fw-bold fs-6">{formatPrice(product.price)}</span>
            <span
              className={clsx(
                'badge',
                outOfStock
                  ? 'bg-danger-subtle text-danger-emphasis'
                  : 'bg-success-subtle text-success-emphasis',
              )}
            >
              {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
            </span>
          </div>

          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-primary btn-sm flex-grow-1"
              disabled={outOfStock}
              onClick={() => onAddToCart(product)}
            >
              Add to Cart
            </button>
            <Link
              to={`/product/${product.id}`}
              className="btn btn-outline-secondary btn-sm"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductCard
