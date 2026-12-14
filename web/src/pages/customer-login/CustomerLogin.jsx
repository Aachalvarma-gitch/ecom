import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import clsx from 'clsx'
import { useSelector } from 'react-redux'
import {
  useResendOtpMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
} from '../../redux/services/customer.service'

const emailSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
})

const otpSchema = z.object({
  otp: z
    .string()
    .min(4, 'Enter the code from your email')
    .max(8, 'Enter the code from your email')
    .regex(/^\d+$/, 'The code contains digits only'),
})

const formatTime = (seconds) => {
  const safe = Math.max(0, seconds)
  const mins = String(Math.floor(safe / 60)).padStart(2, '0')
  const secs = String(safe % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

const CustomerLogin = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const authenticated = useSelector((state) => state.customer.authenticated)

  const [sendOtp, sendState] = useSendOtpMutation()
  const [resendOtp, resendState] = useResendOtpMutation()
  const [verifyOtp, verifyState] = useVerifyOtpMutation()

  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [serverError, setServerError] = useState('')
  const [expirySeconds, setExpirySeconds] = useState(0)
  const [resendSeconds, setResendSeconds] = useState(0)

  const emailForm = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  })
  const otpForm = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  })

  // Single countdown drives both the OTP expiry and the resend cooldown.
  useEffect(() => {
    if (step !== 'otp') return undefined
    const timer = setInterval(() => {
      setExpirySeconds((value) => (value > 0 ? value - 1 : 0))
      setResendSeconds((value) => (value > 0 ? value - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [step])

  const redirectTo = location.state?.from || '/customer'

  if (authenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const onSend = async (values) => {
    setServerError('')
    try {
      const response = await sendOtp({ email: values.email.trim() }).unwrap()
      setEmail(values.email.trim().toLowerCase())
      setExpirySeconds((response.expiresInMinutes || 10) * 60)
      setResendSeconds(response.resendCooldown || 60)
      setStep('otp')
      otpForm.reset({ otp: '' })
      toast.success(response.message || 'OTP sent to your email')
    } catch (error) {
      const message =
        error?.data?.message || 'Unable to send OTP. Please try again.'
      setServerError(message)
      toast.error(message)
    }
  }

  const onVerify = async (values) => {
    setServerError('')
    try {
      const response = await verifyOtp({ email, otp: values.otp.trim() }).unwrap()
      toast.success('Signed in successfully')
      navigate(location.state?.from || '/customer', {
        replace: true,
        state: response?.result ? { customer: response.result } : undefined,
      })
    } catch (error) {
      const message = error?.data?.message || 'Invalid verification code'
      setServerError(message)
      toast.error(message)
    }
  }

  const onResend = async () => {
    setServerError('')
    try {
      const response = await resendOtp({ email }).unwrap()
      setExpirySeconds((response.expiresInMinutes || 10) * 60)
      setResendSeconds(response.resendCooldown || 60)
      toast.success('A new code has been sent')
    } catch (error) {
      const message = error?.data?.message || 'Unable to resend OTP'
      if (error?.data?.retryAfter) setResendSeconds(error.data.retryAfter)
      setServerError(message)
      toast.error(message)
    }
  }

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-6 col-lg-5">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h1 className="h4 mb-1 text-center">Customer Login</h1>
              <p className="text-muted text-center small mb-4">
                {step === 'email'
                  ? 'Sign in with a one-time code sent to your email.'
                  : `Enter the 6-digit code sent to ${email}.`}
              </p>

              {step === 'email' && (
                <form onSubmit={emailForm.handleSubmit(onSend)} noValidate>
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                      Registered email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      className={clsx(
                        'form-control',
                        emailForm.formState.errors.email && 'is-invalid',
                      )}
                      {...emailForm.register('email')}
                    />
                    {emailForm.formState.errors.email && (
                      <div className="invalid-feedback">
                        {emailForm.formState.errors.email.message}
                      </div>
                    )}
                  </div>

                  {serverError && (
                    <div className="alert alert-danger py-2" role="alert">
                      {serverError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={sendState.isLoading || emailForm.formState.isSubmitting}
                  >
                    {sendState.isLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Sending OTP...
                      </>
                    ) : (
                      'Send OTP'
                    )}
                  </button>
                </form>
              )}

              {step === 'otp' && (
                <form onSubmit={otpForm.handleSubmit(onVerify)} noValidate>
                  <div className="mb-3">
                    <label htmlFor="otp" className="form-label">
                      Verification code
                    </label>
                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={8}
                      placeholder="••••••"
                      className={clsx(
                        'form-control text-center fs-4',
                        otpForm.formState.errors.otp && 'is-invalid',
                      )}
                      {...otpForm.register('otp')}
                    />
                    {otpForm.formState.errors.otp && (
                      <div className="invalid-feedback">
                        {otpForm.formState.errors.otp.message}
                      </div>
                    )}
                  </div>

                  <p
                    className={clsx(
                      'small mb-3',
                      expirySeconds > 0 ? 'text-muted' : 'text-danger',
                    )}
                  >
                    {expirySeconds > 0
                      ? `Code expires in ${formatTime(expirySeconds)}`
                      : 'This code has expired. Request a new one.'}
                  </p>

                  {serverError && (
                    <div className="alert alert-danger py-2" role="alert">
                      {serverError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={verifyState.isLoading || expirySeconds === 0}
                  >
                    {verifyState.isLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Verifying...
                      </>
                    ) : (
                      'Verify & Sign In'
                    )}
                  </button>

                  <div className="d-flex justify-content-between align-items-center mt-3">
                    <button
                      type="button"
                      className="btn btn-link p-0"
                      onClick={() => {
                        setStep('email')
                        setServerError('')
                      }}
                      disabled={verifyState.isLoading}
                    >
                      Change email
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={onResend}
                      disabled={resendState.isLoading || resendSeconds > 0}
                    >
                      {resendState.isLoading
                        ? 'Sending...'
                        : resendSeconds > 0
                          ? `Resend in ${formatTime(resendSeconds)}`
                          : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default CustomerLogin
