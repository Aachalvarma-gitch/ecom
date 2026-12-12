import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  decreaseQty,
  increaseQty,
  removeFromCart,
  selectCartItems,
  selectCartSubtotal,
} from '../../redux/slices/cart.slice'
import {
  FREE_SHIPPING_THRESHOLD,
  IMAGE_PLACEHOLDER,
  formatPrice,
  getShipping,
  handleImageError,
} from '../../utils/products'

const Cart = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const items = useSelector(selectCartItems)
  const subtotal = useSelector(selectCartSubtotal)

  const shipping = getShipping(subtotal)
  const total = subtotal + shipping

  if (items.length === 0) {
    return (
      <main className="container py-5">
        <div className="text-center py-5">
          <h1 className="h3 mb-3">Your cart is empty</h1>
          <p className="text-muted mb-4">
            Looks like you have not added any products yet.
          </p>
          <Link to="/" className="btn btn-primary">
            Continue Shopping
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="container py-4 py-md-5">
      <h1 className="h3 mb-4">Shopping Cart</h1>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          {items.map((item) => {
            const outOfStock = item.stock <= 0
            return (
              <div className="card mb-3 shadow-sm border-0" key={item.id}>
                <div className="card-body d-flex flex-column flex-sm-row gap-3 align-items-sm-center">
                  <Link to={`/product/${item.id}`} className="flex-shrink-0">
                    <img
                      src={item.images || IMAGE_PLACEHOLDER}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="rounded object-fit-cover"
                      style={{ objectFit: 'cover' }}
                      onError={handleImageError}
                    />
                  </Link>

                  <div className="flex-grow-1">
                    <Link
                      to={`/product/${item.id}`}
                      className="fw-semibold text-decoration-none"
                    >
                      {item.name}
                    </Link>
                    <div className="small text-muted">
                      Unit price: {formatPrice(item.price)}
                    </div>
                    <div className="small text-muted">
                      {outOfStock
                        ? 'Out of stock'
                        : `${item.stock} in stock`}
                    </div>
                  </div>

                  <div className="d-flex flex-wrap align-items-center gap-3">
                    <div className="input-group input-group-sm" style={{ width: 130 }}>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => dispatch(decreaseQty(item.id))}
                        disabled={item.qty <= 1}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        -
                      </button>
                      <span className="form-control text-center bg-white" aria-label="Quantity">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => dispatch(increaseQty(item.id))}
                        disabled={outOfStock || item.qty >= item.stock}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        +
                      </button>
                    </div>

                    <div className="fw-semibold text-end" style={{ minWidth: 90 }}>
                      {formatPrice(item.price * item.qty)}
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => dispatch(removeFromCart(item.id))}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )
          })}

          <Link to="/" className="btn btn-outline-secondary">
            Continue Shopping
          </Link>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card shadow-sm border-0 position-sticky" style={{ top: '5rem' }}>
            <div className="card-body">
              <h2 className="h5 mb-3">Order Summary</h2>

              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Subtotal</span>
                <span className="fw-semibold">{formatPrice(subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Shipping</span>
                <span className="fw-semibold">
                  {shipping === 0 ? 'Free' : formatPrice(shipping)}
                </span>
              </div>
              {shipping > 0 && (
                <p className="small text-muted mb-2">
                  Free shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD)}.
                </p>
              )}

              <hr />

              <div className="d-flex justify-content-between mb-3">
                <span className="fw-semibold">Total</span>
                <span className="fw-bold fs-5">{formatPrice(total)}</span>
              </div>

              <button
                type="button"
                className="btn btn-primary w-100"
                onClick={() => navigate('/order')}
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default Cart
