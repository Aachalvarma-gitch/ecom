import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useGetOrdersQuery } from '../../redux/services/customer.service'
import { formatPrice } from '../../utils/products'
import {
  ORDER_STATUSES,
  ORDER_STATUS_BADGE,
  formatDate,
  statusLabel,
} from '../../utils/orders'

const PAGE_SIZE = 10

const CustomerOrders = () => {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')

  const queryArgs = { page, limit: PAGE_SIZE }
  if (status) queryArgs.status = status

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetOrdersQuery(queryArgs)

  const orders = data?.result ?? []
  const pagination = data?.pagination
  const totalPages = pagination?.totalPages ?? 0

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">My Orders</h1>
          <p className="text-muted mb-0 small">
            Every order placed with your account.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link className="btn btn-outline-secondary btn-sm" to="/customer">
            Dashboard
          </Link>
          <select
            className="form-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            aria-label="Filter orders by status"
            style={{ maxWidth: 200 }}
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading your orders...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load your orders.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && orders.length === 0 && (
        <div className="alert alert-light border text-center mb-0" role="status">
          {status
            ? 'No orders match this status.'
            : 'You have not placed any orders yet.'}
        </div>
      )}

      {!isLoading && !isError && orders.length > 0 && (
        <>
          {isFetching && <p className="text-muted small mb-2">Updating results...</p>}
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th scope="col">Order ID</th>
                  <th scope="col">Date</th>
                  <th scope="col">Product</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end">Details</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((item) => (
                  <tr key={item.id}>
                    <td className="text-muted">#{item.id}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td style={{ maxWidth: 260 }}>
                      <div className="text-truncate">
                        {item.product?.name || 'Product removed'}
                      </div>
                    </td>
                    <td>{item.qty}</td>
                    <td>{formatPrice(item.total)}</td>
                    <td>
                      <span
                        className={`badge ${
                          ORDER_STATUS_BADGE[item.status] || 'text-bg-secondary'
                        }`}
                      >
                        {statusLabel(item.status)}
                      </span>
                    </td>
                    <td className="text-end">
                      <Link
                        className="btn btn-sm btn-outline-primary"
                        to={`/customer/orders/${item.id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav
              className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2"
              aria-label="Orders pagination"
            >
              <p className="text-muted small mb-0">
                Page {pagination.page} of {totalPages} · {pagination.total} orders
              </p>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page >= totalPages || isFetching}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </main>
  )
}

export default CustomerOrders
