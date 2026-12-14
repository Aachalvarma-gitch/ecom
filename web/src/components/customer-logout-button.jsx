import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useLogoutMutation } from '../redux/services/customer.service'
import { clearCustomer } from '../redux/slices/customer.slice'

const CustomerLogoutButton = ({
  className = 'btn btn-outline-secondary btn-sm',
  label = 'Logout',
}) => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [logout, { isLoading }] = useLogoutMutation()

  const handleLogout = async () => {
    try {
      await logout().unwrap()
    } catch {
      // Even if the API call fails we still clear the local session.
    }
    dispatch(clearCustomer())
    toast.success('Signed out')
    navigate('/customer/login', { replace: true })
  }

  return (
    <button
      type="button"
      className={className}
      onClick={handleLogout}
      disabled={isLoading}
    >
      {isLoading ? 'Signing out...' : label}
    </button>
  )
}

export default CustomerLogoutButton
