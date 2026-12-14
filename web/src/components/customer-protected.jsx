import { useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useCheckCustomerAuthQuery } from '../redux/services/customer.service'

// Protects every /customer/* page. Because the web session lives in an
// httpOnly cookie, the guard confirms it with the API instead of trusting any
// client-side flag.
const CustomerProtected = ({ children }) => {
  const { authenticated, checked } = useSelector((state) => state.customer)
  const { isLoading, isFetching } = useCheckCustomerAuthQuery()
  const location = useLocation()

  if (!checked && (isLoading || isFetching)) {
    return (
      <main className="container py-5">
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Checking your session...</span>
        </div>
      </main>
    )
  }

  if (!authenticated) {
    return (
      <Navigate
        to="/customer/login"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  return children ?? <Outlet />
}

export default CustomerProtected
