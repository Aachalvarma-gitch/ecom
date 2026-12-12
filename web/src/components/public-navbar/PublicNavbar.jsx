import { Link, NavLink } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectCartCount } from '../../redux/slices/cart.slice'

const PublicNavbar = () => {
  const cartCount = useSelector(selectCartCount)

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
