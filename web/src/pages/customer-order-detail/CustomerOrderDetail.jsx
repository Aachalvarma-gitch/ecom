import { Link, useParams } from 'react-router-dom'
import { useGetOrderQuery } from '../../redux/services/customer.service'
import {
  IMAGE_PLACEHOLDER,
  formatPrice,
  handleImageError,
  productSummary,
} from '../../utils/products'
import { ORDER_STATUS_BADGE, formatDate, statusLabel } from '../../utils/orders'

const CustomerOrderDetail = () => {
  const { id } = useParams()
  const { data, isLoading, isError, error, refetch } = useGetOrderQuery(id, {
    skip: !id,
  })
  const order = data?.result

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0">Order #{id}</h1>
        <Link className="btn btn-outline-secondary btn-sm" to="/customer/orders">
          Back to orders
        </Link>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading order...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load this order.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && order && (
        <div className="card shadow-sm">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span
                className={`badge ${
                  ORDER_STATUS_BADGE[order.status] || 'text-bg-secondary'
                }`}
              >
                {statusLabel(order.status)}
              </span>
              <span className="text-muted small">
                Placed {formatDate(order.createdAt)}
              </span>
            </div>

            <h2 className="h6 text-uppercase text-muted small mb-3">Item</h2>
            {order.item ? (
              <div className="d-flex align-items-center gap-3">
                <img
                  src={order.item.images || IMAGE_PLACEHOLDER}
                  alt={order.item.name}
                  width={72}
                  height={72}
                  className="rounded"
                  style={{ objectFit: 'cover' }}
                  onError={handleImageError}
                />
                <div className="flex-grow-1">
                  <div className="fw-semibold">{order.item.name}</div>
                  <div className="text-muted small">{productSummary(order.item)}</div>
                  <div className="text-muted small">
                    {order.qty} × {formatPrice(order.item.price)}
                  </div>
                </div>
                <div className="fw-semibold">{formatPrice(order.pricing?.subtotal)}</div>
              </div>
            ) : (
              <p className="text-muted mb-0">This product is no longer available.</p>
            )}

            <hr />

            <div className="ms-auto" style={{ maxWidth: 320 }}>
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">Subtotal</span>
                <span>{formatPrice(order.pricing?.subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">Shipping</span>
                <span>
                  {order.pricing?.shipping
                    ? formatPrice(order.pricing.shipping)
                    : 'Free'}
                </span>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">Taxes</span>
                <span>{formatPrice(order.pricing?.taxes)}</span>
              </div>
              <div className="d-flex justify-content-between border-top pt-2 mt-1 fw-semibold">
                <span>Total</span>
                <span>{formatPrice(order.pricing?.total)}</span>
              </div>
            </div>

            <hr />

            <div className="d-flex justify-content-between">
              <span className="text-muted">Payment method</span>
              <span>{order.payment?.method || 'Cash on Delivery'}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Payment status</span>
              <span>{order.payment?.status || 'Pending'}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default CustomerOrderDetail
