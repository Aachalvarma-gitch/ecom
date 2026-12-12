import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import PublicNavbar from './components/public-navbar/PublicNavbar';
import Home from './pages/home/Home';
import ProductDetail from './pages/product-detail/ProductDetail';
import Cart from './pages/cart/Cart';
import Order from './pages/order/Order';
import Login from './pages/login/Login';
import AdminDashboard from './pages/admin-dashboard/AdminDashboard';
import AdminProduct from './pages/admin-product/AdminProduct';
import AdminUsers from './pages/admin-users/AdminUsers';
import AdminOrders from './pages/admin-orders/AdminOrders';
import AdminNavbar from './components/admin-navbar/AdminNavbar';
import AdminProtected from './components/admin-protected';
const App = () => {
  return <>
    
    <BrowserRouter>
      <Routes>
        <Route path='/' element={<> <PublicNavbar /> <Outlet /> </>}>
          <Route index element={<Home />} />
          <Route path='product/:id' element={<ProductDetail />} />
          <Route path='cart' element={<Cart />} />
          <Route path='order' element={<Order />} />
          <Route path='login' element={<Login />} />
        </Route>
        <Route path='/admin' element={<AdminProtected> <AdminNavbar /> <Outlet /> </AdminProtected>}>
          <Route index element={<AdminDashboard />} />
          <Route path='product' element={<AdminProduct />} />
          <Route path='users' element={<AdminUsers />} />
          <Route path='orders' element={<AdminOrders />} />
        </Route>
        <Route path='*' element={<h1>Page Not Found</h1>} />
      </Routes>
    </BrowserRouter>
  </>
}

export default App