import { Link, NavLink } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectCartCount } from '../../redux/slices/cart.slice'
import { useCheckCustomerAuthQuery } from '../../redux/services/customer.service'
import CustomerLogoutButton from '../customer-logout-button'

const PublicNavbar = () => {
  const cartCount = useSelector(selectCartCount)
  const authenticated = useSelector((state) => state.customer.authenticated)
  const user = useSelector((state) => state.customer.user)

  // Confirms the cookie session once and seeds the customer slice app-wide.
  useCheckCustomerAuthQuery()

  return (
    <nav className="navbar navbar-expand navbar-light bg-white border-bottom sticky-top">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          Shop<span className="text-primary">Ease</span>
        </Link>

        <ul className="navbar-nav flex-row align-items-center gap-3 ms-auto">
          <li className="nav-item">
            <NavLink className="nav-link" to="/" end>
              Home
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink className="nav-link" to="/cart">
              Cart
              {cartCount > 0 && (
                <span className="badge rounded-pill bg-primary ms-1">{cartCount}</span>
              )}
            </NavLink>
          </li>

          {authenticated ? (
            <>
              <li className="nav-item">
                <NavLink className="nav-link" to="/customer" end>
                  Dashboard
                </NavLink>
              </li>
              <li className="nav-item d-none d-md-block">
                <NavLink className="nav-link" to="/customer/orders">
                  My Orders
                </NavLink>
              </li>
              <li className="nav-item d-none d-md-block">
                <NavLink className="nav-link" to="/customer/profile">
                  {user?.name ? user.name.split(' ')[0] : 'Profile'}
                </NavLink>
              </li>
              <li className="nav-item">
                <CustomerLogoutButton className="btn btn-outline-secondary btn-sm" />
              </li>
            </>
          ) : (
            <li className="nav-item">
              <NavLink className="nav-link" to="/customer/login">
                Customer Login
              </NavLink>
            </li>
          )}

          <li className="nav-item">
            <NavLink className="nav-link" to="/login">
              Login
            </NavLink>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default PublicNavbar
