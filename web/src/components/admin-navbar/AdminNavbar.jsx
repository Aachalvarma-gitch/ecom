import { NavLink } from 'react-router-dom'
import { useAdminLogoutMutation } from '../../redux/services/auth.service'
import { useSelector } from 'react-redux'

const AdminNavbar = () => {
  const [adminLogout] = useAdminLogoutMutation()
  const {user}=useSelector(state=>state.auth)
  return (
    <nav className="navbar navbar-expand navbar-dark bg-dark">
      <div className="container">
        <ul className="navbar-nav flex-row gap-3">
          <li className="nav-item">
            <NavLink className="nav-link" to="/admin" end>
              Dashboard
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink className="nav-link" to="/admin/product">
              Products
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink className="nav-link" to="/admin/users">
              Users
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink className="nav-link" to="/admin/orders">
              Orders
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink className="nav-link" to="/" end>
              Home
            </NavLink>
          </li>

          <li>
              <div className="dropdown">
                <button className="btn btn-light dropdown-toggle" type="button" id="dropdownMenuButton1" data-bs-toggle="dropdown" >
                 {user&&user.name}
                 </button>
                <ul className="dropdown-menu">
                  <li><a className="dropdown-item" href="#">profile</a></li>
                  <li><a className="dropdown-item" href="#">setting</a></li>
                  <li><button className="dropdown-item text-danger" onClick={adminLogout}>
                    logout
                  </button></li>
                </ul>
              </div>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default AdminNavbar
