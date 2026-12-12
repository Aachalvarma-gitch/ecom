function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div className="container py-5">
      <div className="alert alert-danger" role="alert">
        <h2 className="h5">Something went wrong</h2>
        <pre className="mb-3">{error.message}</pre>
        <button
          type="button"
          className="btn btn-primary"
          onClick={resetErrorBoundary}
        >
          Try again
        </button>
      </div>
    </div>
  )
}

export default ErrorFallback
