import { useSelector } from "react-redux"
import { Navigate } from "react-router-dom"

const AdminProtected = ({children}) => {
    const {user,token}=useSelector(state=>state.auth)
  return user && token
    ? children
    : <Navigate to="/login" />
}

export default AdminProtected