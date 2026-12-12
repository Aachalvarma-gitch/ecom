import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import {
  useReadOrderQuery,
  useReadOrdersQuery,
  useReadOrderStatusesQuery,
  useUpdateOrderStatusMutation,
} from '../../redux/services/admin.service'
import {
  IMAGE_PLACEHOLDER,
  formatPrice,
  handleImageError,
} from '../../utils/products'

const PAGE_SIZE = 10

const STATUS_BADGE = {
  placed: 'text-bg-secondary',
  confirmed: 'text-bg-info',
  shipped: 'text-bg-primary',
  delivered: 'text-bg-success',
  cancelled: 'text-bg-danger',
}

const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const AdminOrders = () => {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const [nextStatus, setNextStatus] = useState('')
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const queryArgs = { page, limit: PAGE_SIZE, search }
  if (statusFilter) queryArgs.status = statusFilter

  const { data, isLoading, isFetching, isError, error, refetch } =
    useReadOrdersQuery(queryArgs)
  const statusesQuery = useReadOrderStatusesQuery()
  const {
    data: detailData,
    isLoading: detailLoading,
    isError: detailIsError,
    error: detailError,
  } = useReadOrderQuery(selectedId, { skip: !selectedId })
  const [updateOrderStatus, updateState] = useUpdateOrderStatusMutation()

  const orders = data?.result ?? []
  const pagination = data?.pagination
  const totalPages = pagination?.totalPages ?? 0
  const statuses = statusesQuery.data?.result ?? []
  const transitions = statusesQuery.data?.transitions ?? {}
  const order = detailData?.result

  const statusLabel = (value) =>
    statuses.find((item) => item.value === value)?.label || value || '-'

  const modalRef = useRef(null)

  const showModal = () => {
    if (!modalRef.current || !window.bootstrap) return
    window.bootstrap.Modal.getOrCreateInstance(modalRef.current).show()
  }

  useEffect(() => {
    const element = modalRef.current
    if (!element) return
    const handleHidden = () => {
      setSelectedId(null)
      setNextStatus('')
      setConfirming(false)
    }
    element.addEventListener('hidden.bs.modal', handleHidden)
    return () => element.removeEventListener('hidden.bs.modal', handleHidden)
  }, [])

  const openDetails = (id) => {
    setSelectedId(id)
    setNextStatus('')
    setConfirming(false)
    showModal()
  }

  const allowedNext = order ? transitions[order.status] ?? [] : []

  const confirmStatusUpdate = async () => {
    if (!order || !nextStatus) return

    try {
      await updateOrderStatus({ id: order.id, status: nextStatus }).unwrap()
      toast.success('Order status updated successfully')
      setConfirming(false)
      setNextStatus('')
    } catch (requestError) {
      toast.error(
        requestError?.data?.message || 'Unable to update order status',
      )
    }
  }

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Orders</h1>
          <p className="text-muted mb-0 small">
            Review customer orders and move them through the fulfilment flow.
          </p>
        </div>
        <div className="d-flex flex-column flex-sm-row gap-2">
          <div className="input-group" style={{ maxWidth: 320 }}>
            <span className="input-group-text">Search</span>
            <input
              type="search"
              className="form-control"
              placeholder="Order ID, customer or product"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search orders"
            />
          </div>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value)
              setPage(1)
            }}
            aria-label="Filter orders by status"
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading orders...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load orders.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && orders.length === 0 && (
        <div className="alert alert-light border text-center mb-0" role="status">
          {search || statusFilter
            ? 'No orders match your filters.'
            : 'No orders have been placed yet.'}
        </div>
      )}

      {!isLoading && !isError && orders.length > 0 && (
        <>
          {isFetching && (
            <p className="text-muted small mb-2">Updating results...</p>
          )}
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th scope="col">Order ID</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Email</th>
                  <th scope="col">Product</th>
                  <th scope="col">Order Date</th>
                  <th scope="col">Total</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((item) => (
                  <tr key={item.id}>
                    <td className="text-muted">#{item.id}</td>
                    <td className="fw-semibold">{item.customer?.name || '-'}</td>
                    <td>{item.customer?.email || '-'}</td>
                    <td style={{ maxWidth: 200 }}>
                      <div className="text-truncate">
                        {item.product?.name || 'Product removed'}
                      </div>
                      <div className="text-muted small">Qty {item.qty}</div>
                    </td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>{formatPrice(item.total)}</td>
                    <td>
                      <span className="badge text-bg-warning">
                        {item.payment?.method || 'COD'} ·{' '}
                        {item.payment?.status || 'Pending'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          STATUS_BADGE[item.status] || 'text-bg-secondary'
                        }`}
                      >
                        {statusLabel(item.status)}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openDetails(item.id)}
                      >
                        View
                      </button>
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
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      <div
        className="modal fade"
        id="orderDetailsModal"
        tabIndex={-1}
        aria-labelledby="orderDetailsModalLabel"
        aria-hidden="true"
        ref={modalRef}
      >
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="orderDetailsModalLabel">
                {selectedId ? `Order #${selectedId}` : 'Order details'}
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>

            <div className="modal-body">
              {detailLoading && (
                <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-4">
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  <span>Loading order...</span>
                </div>
              )}

              {detailIsError && (
                <div className="alert alert-danger mb-0">
                  {detailError?.data?.message || 'Unable to load this order.'}
                </div>
              )}

              {!detailLoading && !detailIsError && order && (
                <>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span
                      className={`badge ${
                        STATUS_BADGE[order.status] || 'text-bg-secondary'
                      }`}
                    >
                      {statusLabel(order.status)}
                    </span>
                    <span className="text-muted small">
                      Placed {formatDate(order.createdAt)}
                    </span>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <h6 className="text-uppercase text-muted small mb-2">
                        Customer
                      </h6>
                      {order.customer ? (
                        <address className="mb-0">
                          <div className="fw-semibold">{order.customer.name}</div>
                          <div>{order.customer.email}</div>
                          <div>{order.customer.mobile}</div>
                          <div className="text-muted mt-1">
                            {order.customer.address}
                          </div>
                          <div className="mt-2">
                            <span className="text-muted small me-2">Account</span>
                            <span
                              className={`badge ${
                                order.customer.status === 'blocked'
                                  ? 'text-bg-danger'
                                  : 'text-bg-success'
                              }`}
                            >
                              {order.customer.status === 'blocked'
                                ? 'Blocked'
                                : 'Active'}
                            </span>
                          </div>
                        </address>
                      ) : (
                        <p className="text-muted mb-0">Customer unavailable</p>
                      )}
                    </div>

                    <div className="col-12 col-md-6">
                      <h6 className="text-uppercase text-muted small mb-2">
                        Delivery &amp; payment
                      </h6>
                      <div className="small">
                        <div className="d-flex justify-content-between">
                          <span className="text-muted">Payment method</span>
                          <span>{order.payment?.method || 'COD'}</span>
                        </div>
                        <div className="d-flex justify-content-between">
                          <span className="text-muted">Payment status</span>
                          <span>{order.payment?.status || 'Pending'}</span>
                        </div>
                        <div className="d-flex justify-content-between">
                          <span className="text-muted">Gender</span>
                          <span className="text-capitalize">
                            {order.customer?.gender || '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <hr />

                  <h6 className="text-uppercase text-muted small mb-2">
                    Ordered item
                  </h6>
                  {order.item ? (
                    <div className="d-flex align-items-center gap-3">
                      <img
                        src={order.item.images || IMAGE_PLACEHOLDER}
                        alt={order.item.name}
                        width={64}
                        height={64}
                        className="rounded"
                        style={{ objectFit: 'cover' }}
                        onError={handleImageError}
                      />
                      <div className="flex-grow-1">
                        <div className="fw-semibold">{order.item.name}</div>
                        <div className="text-muted small">
                          {[order.item.brand, order.item.category, order.item.size]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                        <div className="text-muted small">
                          {order.qty} × {formatPrice(order.item.price)}
                        </div>
                      </div>
                      <div className="fw-semibold">
                        {formatPrice(order.pricing?.subtotal)}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted mb-0">Product no longer available</p>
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

                  <h6 className="text-uppercase text-muted small mb-2">
                    Update status
                  </h6>
                  {allowedNext.length > 0 ? (
                    <>
                      <div className="d-flex flex-column flex-sm-row gap-2">
                        <select
                          className="form-select"
                          value={nextStatus}
                          onChange={(event) => {
                            setNextStatus(event.target.value)
                            setConfirming(false)
                          }}
                          aria-label="Select next order status"
                          disabled={updateState.isLoading}
                        >
                          <option value="">Select next status</option>
                          {allowedNext.map((value) => (
                            <option key={value} value={value}>
                              {statusLabel(value)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={
                            !nextStatus ||
                            updateState.isLoading ||
                            nextStatus === order.status
                          }
                          onClick={() => setConfirming(true)}
                        >
                          Update Status
                        </button>
                      </div>

                      {confirming && nextStatus && (
                        <div className="alert alert-warning mt-3 mb-0">
                          <p className="mb-2">
                            Change this order from{' '}
                            <strong>{statusLabel(order.status)}</strong> to{' '}
                            <strong>{statusLabel(nextStatus)}</strong>? This
                            cannot be undone.
                          </p>
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-warning"
                              onClick={confirmStatusUpdate}
                              disabled={updateState.isLoading}
                            >
                              {updateState.isLoading ? (
                                <>
                                  <span
                                    className="spinner-border spinner-border-sm me-2"
                                    role="status"
                                    aria-hidden="true"
                                  ></span>
                                  Updating...
                                </>
                              ) : (
                                'Confirm change'
                              )}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => setConfirming(false)}
                              disabled={updateState.isLoading}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-muted mb-0">
                      This order has reached a final status.
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                data-bs-dismiss="modal"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default AdminOrders
