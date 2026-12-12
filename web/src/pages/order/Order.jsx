import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-toastify'
import clsx from 'clsx'
import { useCreateOrderMutation } from '../../redux/services/public.service'
import {
  clearCart,
  selectCartItems,
  selectCartSubtotal,
} from '../../redux/slices/cart.slice'
import {
  IMAGE_PLACEHOLDER,
  formatPrice,
  getShipping,
  handleImageError,
} from '../../utils/products'

const orderSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email'),
  mobile: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .regex(/^[0-9+\-\s]{7,15}$/, 'Enter a valid phone number'),
  address: z.string().trim().min(5, 'Please enter your shipping address'),
  gender: z
    .string()
    .refine((value) => ['male', 'female'].includes(value), 'Select gender'),
})

const Order = () => {
  const dispatch = useDispatch()
  const items = useSelector(selectCartItems)
  const subtotal = useSelector(selectCartSubtotal)
  const [createOrder, { isLoading }] = useCreateOrderMutation()
  const [confirmation, setConfirmation] = useState(null)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      name: '',
      email: '',
      mobile: '',
      address: '',
      gender: '',
    },
  })

  const busy = isLoading || isSubmitting
  const shipping = getShipping(subtotal)
  const total = subtotal + shipping

  const onSubmit = async (values) => {
    if (items.length === 0) return

    setServerError('')

    try {
      const result = await createOrder({
        customer: {
          name: values.name,
          email: values.email,
          mobile: values.mobile,
          address: values.address,
          gender: values.gender,
        },
        items: items.map((item) => ({ productId: item.id, qty: item.qty })),
      }).unwrap()

      setConfirmation(result.result)
      dispatch(clearCart())
      reset()
      toast.success('Order placed successfully')
    } catch (requestError) {
      const message =
        requestError?.data?.message ||
        'Unable to place your order. Please try again.'
      setServerError(message)
      toast.error(message)
    }
  }

  if (confirmation) {
    return (
      <main className="container py-4 py-md-5">
        <div className="row justify-content-center">
          <div className="col-12 col-lg-8">
            <div className="card shadow-sm border-0">
              <div className="card-body p-4 p-md-5">
                <div className="text-center mb-4">
                  <div className="display-6 text-success mb-2">Order Confirmed</div>
                  <p className="text-muted mb-1">
                    Thank you{confirmation.customerName ? `, ${confirmation.customerName}` : ''}!
                  </p>
                  <p className="mb-0">
                    Your order ID is{' '}
                    <span className="fw-bold">#{confirmation.orderId}</span>
                  </p>
                </div>

                <h2 className="h6 text-uppercase text-muted mb-3">Items</h2>
                <ul className="list-group list-group-flush mb-3">
                  {confirmation.items?.map((item) => (
                    <li
                      className="list-group-item d-flex justify-content-between align-items-center px-0"
                      key={`${item.productId}-${item.qty}`}
                    >
                      <span>
                        {item.name}
                        <span className="text-muted"> × {item.qty}</span>
                      </span>
                      <span className="fw-semibold">{formatPrice(item.subtotal)}</span>
                    </li>
                  ))}
                </ul>

                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatPrice(confirmation.subtotal)}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Shipping</span>
                  <span>
                    {confirmation.shipping === 0
                      ? 'Free'
                      : formatPrice(confirmation.shipping)}
                  </span>
                </div>
                <div className="d-flex justify-content-between border-top pt-2 mt-2">
                  <span className="fw-semibold">Total</span>
                  <span className="fw-bold">{formatPrice(confirmation.total)}</span>
                </div>

                <div className="d-flex flex-column flex-sm-row gap-2 mt-4">
                  <Link to="/" className="btn btn-primary flex-grow-1">
                    Continue Shopping
                  </Link>
                  <Link to="/cart" className="btn btn-outline-secondary">
                    View Cart
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <main className="container py-5">
        <div className="text-center py-5">
          <h1 className="h3 mb-3">Your cart is empty</h1>
          <p className="text-muted mb-4">
            Add some products to your cart before checking out.
          </p>
          <Link to="/" className="btn btn-primary">
            Continue Shopping
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="container py-4 py-md-5">
      <h1 className="h3 mb-4">Checkout</h1>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm border-0">
            <div className="card-body p-4">
              <h2 className="h5 mb-3">Customer Details</h2>

              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label htmlFor="name" className="form-label">
                      Full Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      className={clsx('form-control', errors.name && 'is-invalid')}
                      {...register('name')}
                    />
                    {errors.name && (
                      <div className="invalid-feedback">{errors.name.message}</div>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="email" className="form-label">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      className={clsx('form-control', errors.email && 'is-invalid')}
                      {...register('email')}
                    />
                    {errors.email && (
                      <div className="invalid-feedback">{errors.email.message}</div>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="mobile" className="form-label">
                      Phone Number
                    </label>
                    <input
                      id="mobile"
                      type="tel"
                      autoComplete="tel"
                      className={clsx('form-control', errors.mobile && 'is-invalid')}
                      {...register('mobile')}
                    />
                    {errors.mobile && (
                      <div className="invalid-feedback">{errors.mobile.message}</div>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="gender" className="form-label">
                      Gender
                    </label>
                    <select
                      id="gender"
                      className={clsx('form-select', errors.gender && 'is-invalid')}
                      {...register('gender')}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                    {errors.gender && (
                      <div className="invalid-feedback">{errors.gender.message}</div>
                    )}
                  </div>

                  <div className="col-12">
                    <label htmlFor="address" className="form-label">
                      Shipping Address
                    </label>
                    <textarea
                      id="address"
                      rows={3}
                      className={clsx('form-control', errors.address && 'is-invalid')}
                      placeholder="Street, city, state and postal code"
                      {...register('address')}
                    />
                    {errors.address && (
                      <div className="invalid-feedback">{errors.address.message}</div>
                    )}
                  </div>
                </div>

                {serverError && (
                  <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
                    {serverError}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary w-100 mt-4"
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Placing Order...
                    </>
                  ) : (
                    `Place Order · ${formatPrice(total)}`
                  )}
                </button>
                <p className="text-muted small text-center mt-2 mb-0">
                  Prices and totals are verified securely on the server.
                </p>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h2 className="h5 mb-3">Order Summary</h2>

              <ul className="list-group list-group-flush mb-3">
                {items.map((item) => (
                  <li
                    className="list-group-item d-flex align-items-center gap-2 px-0"
                    key={item.id}
                  >
                    <img
                      src={item.images || IMAGE_PLACEHOLDER}
                      alt={item.name}
                      width={48}
                      height={48}
                      className="rounded"
                      style={{ objectFit: 'cover' }}
                      onError={handleImageError}
                    />
                    <div className="flex-grow-1">
                      <div className="small fw-semibold text-truncate" style={{ maxWidth: 220 }}>
                        {item.name}
                      </div>
                      <div className="small text-muted">
                        {formatPrice(item.price)} × {item.qty}
                      </div>
                    </div>
                    <span className="small fw-semibold">
                      {formatPrice(item.price * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Shipping</span>
                <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
              </div>
              <div className="d-flex justify-content-between border-top pt-2 mt-2">
                <span className="fw-semibold">Total</span>
                <span className="fw-bold fs-5">{formatPrice(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default Order
