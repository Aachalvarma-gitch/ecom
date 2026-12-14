import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import clsx from 'clsx'
import {
  useGetMeQuery,
  useUpdateProfileMutation,
} from '../../redux/services/customer.service'

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, 'Enter a valid phone number'),
  address: z.string().trim().min(5, 'Address must be at least 5 characters'),
  gender: z.enum(['male', 'female']),
})

const CustomerProfile = () => {
  const { data, isLoading, isError, error, refetch } = useGetMeQuery()
  const [updateProfile, updateState] = useUpdateProfileMutation()
  const customer = data?.result

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', mobile: '', address: '', gender: 'male' },
  })

  // Populate the form once the real profile arrives (and after every refetch).
  useEffect(() => {
    if (customer) {
      reset({
        name: customer.name || '',
        mobile: customer.mobile || '',
        address: customer.address || '',
        gender: customer.gender === 'female' ? 'female' : 'male',
      })
    }
  }, [customer, reset])

  const onSubmit = async (values) => {
    try {
      const response = await updateProfile({
        name: values.name.trim(),
        mobile: values.mobile.trim(),
        address: values.address.trim(),
        gender: values.gender,
      }).unwrap()
      toast.success(response.message || 'Profile updated')
      reset({
        name: response.result.name,
        mobile: response.result.mobile,
        address: response.result.address,
        gender: response.result.gender,
      })
    } catch (requestError) {
      toast.error(requestError?.data?.message || 'Unable to update profile')
    }
  }

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-1">My Profile</h1>
          <p className="text-muted mb-0 small">
            Update the details we use for your orders.
          </p>
        </div>
        <Link className="btn btn-outline-secondary btn-sm" to="/customer">
          Dashboard
        </Link>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading your profile...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load your profile.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && customer && (
        <div className="row justify-content-center">
          <div className="col-12 col-lg-7">
            <div className="card shadow-sm">
              <div className="card-body p-4">
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                  <div className="mb-3">
                    <label htmlFor="name" className="form-label">Full name</label>
                    <input
                      id="name"
                      className={clsx('form-control', errors.name && 'is-invalid')}
                      {...register('name')}
                    />
                    {errors.name && (
                      <div className="invalid-feedback">{errors.name.message}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">Email (read only)</label>
                    <input
                      id="email"
                      className="form-control"
                      value={customer.email}
                      disabled
                      readOnly
                    />
                    <div className="form-text">
                      Your email identifies your account and cannot be changed here.
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="mobile" className="form-label">Mobile number</label>
                    <input
                      id="mobile"
                      className={clsx('form-control', errors.mobile && 'is-invalid')}
                      {...register('mobile')}
                    />
                    {errors.mobile && (
                      <div className="invalid-feedback">{errors.mobile.message}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label htmlFor="address" className="form-label">Address</label>
                    <textarea
                      id="address"
                      rows={3}
                      className={clsx('form-control', errors.address && 'is-invalid')}
                      {...register('address')}
                    ></textarea>
                    {errors.address && (
                      <div className="invalid-feedback">{errors.address.message}</div>
                    )}
                  </div>

                  <div className="mb-4">
                    <label htmlFor="gender" className="form-label">Gender</label>
                    <select
                      id="gender"
                      className={clsx('form-select', errors.gender && 'is-invalid')}
                      {...register('gender')}
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                    {errors.gender && (
                      <div className="invalid-feedback">{errors.gender.message}</div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={updateState.isLoading || isSubmitting || !isDirty}
                  >
                    {updateState.isLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Saving...
                      </>
                    ) : (
                      'Save changes'
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default CustomerProfile
