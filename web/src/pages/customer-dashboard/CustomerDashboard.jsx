import { Link } from 'react-router-dom'
import { useGetDashboardQuery } from '../../redux/services/customer.service'
import {
  IMAGE_PLACEHOLDER,
  formatPrice,
  handleImageError,
} from '../../utils/products'
import { ORDER_STATUS_BADGE, formatDate, statusLabel } from '../../utils/orders'
import CustomerLogoutButton from '../../components/customer-logout-button'

const StatCard = ({ label, value, tone = 'primary' }) => (
  <div className="col-6 col-lg-3">
    <div className="card h-100 shadow-sm">
      <div className="card-body">
        <p className="text-muted small mb-1">{label}</p>
        <p className={`h4 mb-0 text-${tone}`}>{value}</p>
      </div>
    </div>
  </div>
)

const CustomerDashboard = () => {
  const { data, isLoading, isError, error, refetch } = useGetDashboardQuery()
  const customer = data?.result?.customer
  const stats = data?.result?.stats
  const recentOrders = data?.result?.recentOrders ?? []

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">
            {customer ? `Welcome back, ${customer.name}` : 'My Dashboard'}
          </h1>
          <p className="text-muted mb-0 small">
            {customer?.email || 'Your account overview'} ·{' '}
            <span className="text-capitalize">{customer?.status || 'active'}</span>
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link className="btn btn-primary btn-sm" to="/customer/orders">
            My Orders
          </Link>
          <Link className="btn btn-outline-primary btn-sm" to="/customer/profile">
            Edit Profile
          </Link>
          <CustomerLogoutButton />
        </div>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading your dashboard...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load your dashboard.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && customer && (
        <>
          <div className="row g-3 mb-4">
            <StatCard label="Total Orders" value={stats?.totalOrders ?? 0} tone="primary" />
            <StatCard label="Pending Orders" value={stats?.pendingOrders ?? 0} tone="warning" />
            <StatCard label="Completed Orders" value={stats?.completedOrders ?? 0} tone="success" />
            <StatCard
              label="Total Spent"
              value={formatPrice(stats?.totalSpent ?? 0)}
              tone="dark"
            />
          </div>

          <div className="row g-4">
            <div className="col-12 col-lg-7">
              <div className="card shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h5 mb-0">Recent Orders</h2>
                    <Link className="small" to="/customer/orders">
                      View all
                    </Link>
                  </div>

                  {recentOrders.length === 0 ? (
                    <div className="alert alert-light border text-center mb-0" role="status">
                      You have not placed any orders yet.
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th scope="col">Order</th>
                            <th scope="col">Product</th>
                            <th scope="col">Date</th>
                            <th scope="col">Total</th>
                            <th scope="col">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentOrders.map((item) => (
                            <tr key={item.id}>
                              <td className="text-muted">
                                <Link to={`/customer/orders/${item.id}`}>#{item.id}</Link>
                              </td>
                              <td style={{ maxWidth: 200 }}>
                                <div className="d-flex align-items-center gap-2">
                                  <img
                                    src={item.product?.images || IMAGE_PLACEHOLDER}
                                    alt={item.product?.name || 'Product'}
                                    width={36}
                                    height={36}
                                    className="rounded"
                                    style={{ objectFit: 'cover' }}
                                    onError={handleImageError}
                                  />
                                  <div className="text-truncate">
                                    {item.product?.name || 'Product removed'}
                                    <div className="text-muted small">Qty {item.qty}</div>
                                  </div>
                                </div>
                              </td>
                              <td>{formatDate(item.createdAt)}</td>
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
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="card shadow-sm h-100">
                <div className="card-body">
                  <h2 className="h5 mb-3">Account Details</h2>
                  <dl className="row mb-0">
                    <dt className="col-4 text-muted fw-normal">Name</dt>
                    <dd className="col-8">{customer.name}</dd>
                    <dt className="col-4 text-muted fw-normal">Email</dt>
                    <dd className="col-8 text-break">{customer.email}</dd>
                    <dt className="col-4 text-muted fw-normal">Mobile</dt>
                    <dd className="col-8">{customer.mobile || '-'}</dd>
                    <dt className="col-4 text-muted fw-normal">Gender</dt>
                    <dd className="col-8 text-capitalize">{customer.gender || '-'}</dd>
                    <dt className="col-4 text-muted fw-normal">Address</dt>
                    <dd className="col-8">{customer.address || '-'}</dd>
                    <dt className="col-4 text-muted fw-normal">Member since</dt>
                    <dd className="col-8 mb-0">{formatDate(customer.createdAt)}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  )
}

export default CustomerDashboard
