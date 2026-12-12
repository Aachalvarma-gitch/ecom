import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import {
  useReadUsersQuery,
  useUpdateUserStatusMutation,
} from '../../redux/services/admin.service'

const PAGE_SIZE = 10

const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const statusBadge = (status) =>
  status === 'blocked' ? (
    <span className="badge text-bg-danger">Blocked</span>
  ) : (
    <span className="badge text-bg-success">Active</span>
  )

const AdminUsers = () => {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { data, isLoading, isFetching, isError, error, refetch } =
    useReadUsersQuery({ page, limit: PAGE_SIZE, search })
  const [updateUserStatus, updateState] = useUpdateUserStatusMutation()

  const users = data?.result ?? []
  const pagination = data?.pagination
  const totalPages = pagination?.totalPages ?? 0

  const modalRef = useRef(null)

  const showModal = () => {
    if (!modalRef.current || !window.bootstrap) return
    window.bootstrap.Modal.getOrCreateInstance(modalRef.current).show()
  }

  const hideModal = () => {
    if (!modalRef.current || !window.bootstrap) return
    window.bootstrap.Modal.getOrCreateInstance(modalRef.current).hide()
  }

  useEffect(() => {
    const element = modalRef.current
    if (!element) return
    const handleHidden = () => setTarget(null)
    element.addEventListener('hidden.bs.modal', handleHidden)
    return () => element.removeEventListener('hidden.bs.modal', handleHidden)
  }, [])

  const openStatusChange = (user) => {
    setTarget(user)
    showModal()
  }

  const confirmStatusChange = async () => {
    if (!target) return
    const nextStatus = target.status === 'blocked' ? 'active' : 'blocked'

    try {
      await updateUserStatus({ id: target.id, status: nextStatus }).unwrap()
      toast.success(
        nextStatus === 'blocked'
          ? 'User blocked successfully'
          : 'User unblocked successfully',
      )
      hideModal()
    } catch (requestError) {
      toast.error(requestError?.data?.message || 'Unable to update user')
    }
  }

  const blocking = target?.status !== 'blocked'

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Users</h1>
          <p className="text-muted mb-0 small">
            Manage customer accounts and their access to the store.
          </p>
        </div>
        <div className="input-group" style={{ maxWidth: 320 }}>
          <span className="input-group-text">Search</span>
          <input
            type="search"
            className="form-control"
            placeholder="Name, email or mobile"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search users"
          />
        </div>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading users...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load users.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && users.length === 0 && (
        <div className="alert alert-light border text-center mb-0" role="status">
          {search ? 'No users match your search.' : 'No registered users yet.'}
        </div>
      )}

      {!isLoading && !isError && users.length > 0 && (
        <>
          {isFetching && (
            <p className="text-muted small mb-2">Updating results...</p>
          )}
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Full Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">Status</th>
                  <th scope="col">Registered</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="text-muted">#{user.id}</td>
                    <td className="fw-semibold">{user.name}</td>
                    <td>
                      <a href={`mailto:${user.email}`}>{user.email}</a>
                    </td>
                    <td>{user.mobile || '-'}</td>
                    <td>{statusBadge(user.status)}</td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className={
                          user.status === 'blocked'
                            ? 'btn btn-sm btn-outline-success'
                            : 'btn btn-sm btn-outline-danger'
                        }
                        onClick={() => openStatusChange(user)}
                      >
                        {user.status === 'blocked' ? 'Unblock' : 'Block'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav
              className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2"
              aria-label="Users pagination"
            >
              <p className="text-muted small mb-0">
                Page {pagination.page} of {totalPages} · {pagination.total} users
              </p>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page >= totalPages || isFetching}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      <div
        className="modal fade"
        id="userStatusModal"
        tabIndex={-1}
        aria-labelledby="userStatusModalLabel"
        aria-hidden="true"
        ref={modalRef}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="userStatusModalLabel">
                {blocking ? 'Block User' : 'Unblock User'}
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                disabled={updateState.isLoading}
              ></button>
            </div>
            <div className="modal-body">
              <p className="mb-2">
                {blocking
                  ? 'Blocked users cannot place new orders or access protected store functionality.'
                  : 'This will restore the customer account access immediately.'}
              </p>
              {target && (
                <p className="fw-semibold mb-0">
                  {target.name} · {target.email}
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                data-bs-dismiss="modal"
                disabled={updateState.isLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className={blocking ? 'btn btn-danger' : 'btn btn-success'}
                onClick={confirmStatusChange}
                disabled={updateState.isLoading}
              >
                {updateState.isLoading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    Saving...
                  </>
                ) : blocking ? (
                  'Block User'
                ) : (
                  'Unblock User'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default AdminUsers
