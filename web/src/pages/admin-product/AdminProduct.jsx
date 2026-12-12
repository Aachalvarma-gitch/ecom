import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import clsx from 'clsx'
import { toast } from 'react-toastify'
import {
  useCreateProductMutation,
  useModifyProductMutation,
  useReadProductQuery,
  useRemoveProductMutation,
} from '../../redux/services/admin.service'

const IMAGE_PLACEHOLDER =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#e9ecef"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#6c757d">No image</text></svg>',
  )

const EMPTY_FORM = {
  name: '',
  price: '',
  size: '',
  color: '',
  gender: '',
  stock: '',
  category: '',
  material: '',
  brand: '',
  hero: undefined,
}

const productSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  price: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .refine((value) => Number(value) > 0, 'Price must be a positive number'),
  size: z.string().trim().min(1, 'Size is required'),
  color: z.string().trim().min(1, 'Color is required'),
  gender: z.string().min(1, 'Gender is required'),
  stock: z
    .string()
    .trim()
    .min(1, 'Stock is required')
    .refine(
      (value) => Number.isInteger(Number(value)) && Number(value) >= 0,
      'Stock must be a non-negative integer',
    ),
  category: z.string().trim().min(1, 'Category is required'),
  material: z.string().trim().min(1, 'Material is required'),
  brand: z.string().trim().min(1, 'Brand is required'),
  hero: z.any().optional(),
})

const formatPrice = (value) => {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '-'
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const AdminProduct = () => {
  const { data, isLoading, isError, error, refetch } = useReadProductQuery()
  const [createProduct, createState] = useCreateProductMutation()
  const [modifyProduct, modifyState] = useModifyProductMutation()
  const [removeProduct, removeState] = useRemoveProductMutation()

  const products = data?.result ?? []

  const [mode, setMode] = useState('create')
  const [editing, setEditing] = useState(null)
  const [preview, setPreview] = useState('')
  const [heroFile, setHeroFile] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const productModalRef = useRef(null)
  const deleteModalRef = useRef(null)
  const fileInputRef = useRef(null)
  const objectUrlRef = useRef('')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: EMPTY_FORM,
  })

  const heroField = register('hero')
  const saving = isSubmitting || createState.isLoading || modifyState.isLoading

  const revokePreview = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
  }

  const showModal = (ref) => {
    if (!ref.current || !window.bootstrap) return
    window.bootstrap.Modal.getOrCreateInstance(ref.current).show()
  }

  const hideModal = (ref) => {
    if (!ref.current || !window.bootstrap) return
    window.bootstrap.Modal.getOrCreateInstance(ref.current).hide()
  }

  useEffect(() => {
    return () => revokePreview()
  }, [])

  useEffect(() => {
    const element = productModalRef.current
    if (!element) return
    const handleHidden = () => {
      revokePreview()
      setPreview('')
      setHeroFile(null)
    }
    element.addEventListener('hidden.bs.modal', handleHidden)
    return () => element.removeEventListener('hidden.bs.modal', handleHidden)
  }, [])

  useEffect(() => {
    const element = deleteModalRef.current
    if (!element) return
    const handleHidden = () => setDeleteTarget(null)
    element.addEventListener('hidden.bs.modal', handleHidden)
    return () => element.removeEventListener('hidden.bs.modal', handleHidden)
  }, [])

  const openCreate = () => {
    setMode('create')
    setEditing(null)
    revokePreview()
    setPreview('')
    setHeroFile(null)
    reset(EMPTY_FORM)
    if (fileInputRef.current) fileInputRef.current.value = ''
    showModal(productModalRef)
  }

  const openEdit = (product) => {
    setMode('edit')
    setEditing(product)
    revokePreview()
    setPreview(product.images || '')
    setHeroFile(null)
    reset({
      name: product.name ?? '',
      price: product.price != null ? String(product.price) : '',
      size: product.size ?? '',
      color: product.color ?? '',
      gender: product.gender ?? '',
      stock: product.stock != null ? String(product.stock) : '',
      category: product.category ?? '',
      material: product.material ?? '',
      brand: product.brand ?? '',
      hero: undefined,
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
    showModal(productModalRef)
  }

  const handleHeroChange = (event) => {
    const file = event.target.files?.[0]
    revokePreview()

    if (file) {
      setHeroFile(file)
      setValue('hero', file, { shouldValidate: true })
      clearErrors('hero')
      const objectUrl = URL.createObjectURL(file)
      objectUrlRef.current = objectUrl
      setPreview(objectUrl)
      return
    }

    setHeroFile(null)
    setValue('hero', undefined)
    setPreview(mode === 'edit' ? editing?.images || '' : '')
  }

  const onSubmit = async (values) => {
    const file = heroFile ?? (values.hero instanceof File ? values.hero : undefined)
    const hasImage = file instanceof File

    if (mode === 'create' && !hasImage) {
      setError('hero', { type: 'manual', message: 'Product image is required' })
      return
    }

    const formData = new FormData()
    formData.append('name', values.name.trim())
    formData.append('price', values.price)
    formData.append('size', values.size.trim())
    formData.append('color', values.color.trim())
    formData.append('gender', values.gender)
    formData.append('stock', values.stock)
    formData.append('category', values.category.trim())
    formData.append('material', values.material.trim())
    formData.append('brand', values.brand.trim())
    if (hasImage) {
      formData.append('hero', file)
    }

    try {
      if (mode === 'edit' && editing) {
        await modifyProduct({ id: editing.id, productData: formData }).unwrap()
        toast.success('Product updated successfully')
      } else {
        await createProduct(formData).unwrap()
        toast.success('Product created successfully')
      }

      hideModal(productModalRef)
      reset(EMPTY_FORM)
      revokePreview()
      setPreview('')
      setHeroFile(null)
      setEditing(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (requestError) {
      toast.error(requestError?.data?.message || 'Unable to save product')
    }
  }

  const openDelete = (product) => {
    setDeleteTarget(product)
    showModal(deleteModalRef)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    try {
      await removeProduct(deleteTarget.id).unwrap()
      toast.success('Product deleted successfully')
      hideModal(deleteModalRef)
      setDeleteTarget(null)
    } catch (requestError) {
      toast.error(requestError?.data?.message || 'Unable to delete product')
    }
  }

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <h1 className="h3 mb-0">Products</h1>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          Add Product
        </button>
      </div>

      {isLoading && (
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading products...</span>
        </div>
      )}

      {isError && (
        <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>{error?.data?.message || 'Unable to load products.'}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && products.length === 0 && (
        <div className="alert alert-light border text-center mb-0" role="status">
          No products yet. Click &quot;Add Product&quot; to create your first product.
        </div>
      )}

      {!isLoading && !isError && products.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th scope="col">Image</th>
                <th scope="col">Name</th>
                <th scope="col">Brand</th>
                <th scope="col">Category</th>
                <th scope="col">Price</th>
                <th scope="col">Size</th>
                <th scope="col">Color</th>
                <th scope="col">Gender</th>
                <th scope="col">Stock</th>
                <th scope="col">Material</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <img
                      src={product.images || IMAGE_PLACEHOLDER}
                      alt={product.name}
                      width={48}
                      height={48}
                      className="rounded"
                      style={{ objectFit: 'cover' }}
                      onError={(event) => {
                        event.currentTarget.src = IMAGE_PLACEHOLDER
                      }}
                    />
                  </td>
                  <td className="fw-semibold">{product.name}</td>
                  <td>{product.brand}</td>
                  <td>{product.category}</td>
                  <td>{formatPrice(product.price)}</td>
                  <td>{product.size}</td>
                  <td>{product.color}</td>
                  <td className="text-capitalize">{product.gender}</td>
                  <td>{product.stock}</td>
                  <td>{product.material}</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openEdit(product)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => openDelete(product)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div
        className="modal fade"
        id="productModal"
        tabIndex={-1}
        aria-labelledby="productModalLabel"
        aria-hidden="true"
        ref={productModalRef}
      >
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="d-flex flex-column"
              style={{ minHeight: 0 }}
            >
              <div className="modal-header">
                <h5 className="modal-title" id="productModalLabel">
                  {mode === 'edit' ? 'Edit Product' : 'Add New Product'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  data-bs-dismiss="modal"
                  aria-label="Close"
                  disabled={saving}
                ></button>
              </div>

              <div className="modal-body" style={{ minHeight: 0, overflowY: 'auto' }}>
                <div className="row g-3">
                  <div className="col-12">
                    <label htmlFor="hero" className="form-label">
                      Product Image
                    </label>
                    <div className="d-flex flex-column flex-sm-row align-items-sm-start gap-3">
                      <img
                        src={preview || IMAGE_PLACEHOLDER}
                        alt="Product preview"
                        width={96}
                        height={96}
                        className={clsx('rounded border', errors.hero && 'border-danger')}
                        style={{ objectFit: 'cover' }}
                        onError={(event) => {
                          event.currentTarget.src = IMAGE_PLACEHOLDER
                        }}
                      />
                      <div className="flex-grow-1">
                        <input
                          id="hero"
                          type="file"
                          accept="image/*"
                          className={clsx('form-control', errors.hero && 'is-invalid')}
                          {...heroField}
                          ref={(element) => {
                            heroField.ref(element)
                            fileInputRef.current = element
                          }}
                          onChange={(event) => {
                            heroField.onChange(event)
                            handleHeroChange(event)
                          }}
                        />
                        {errors.hero && (
                          <div className="invalid-feedback d-block">{errors.hero.message}</div>
                        )}
                        <div className="form-text">
                          JPG, PNG or WebP. When editing, leave empty to keep the current image.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="name" className="form-label">
                      Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      className={clsx('form-control', errors.name && 'is-invalid')}
                      {...register('name')}
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="brand" className="form-label">
                      Brand
                    </label>
                    <input
                      id="brand"
                      type="text"
                      className={clsx('form-control', errors.brand && 'is-invalid')}
                      {...register('brand')}
                    />
                    {errors.brand && <div className="invalid-feedback">{errors.brand.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="price" className="form-label">
                      Price
                    </label>
                    <input
                      id="price"
                      type="number"
                      min="0"
                      step="0.01"
                      className={clsx('form-control', errors.price && 'is-invalid')}
                      {...register('price')}
                    />
                    {errors.price && <div className="invalid-feedback">{errors.price.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="stock" className="form-label">
                      Stock
                    </label>
                    <input
                      id="stock"
                      type="number"
                      min="0"
                      step="1"
                      className={clsx('form-control', errors.stock && 'is-invalid')}
                      {...register('stock')}
                    />
                    {errors.stock && <div className="invalid-feedback">{errors.stock.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="size" className="form-label">
                      Size
                    </label>
                    <input
                      id="size"
                      type="text"
                      className={clsx('form-control', errors.size && 'is-invalid')}
                      {...register('size')}
                    />
                    {errors.size && <div className="invalid-feedback">{errors.size.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="color" className="form-label">
                      Color
                    </label>
                    <input
                      id="color"
                      type="text"
                      className={clsx('form-control', errors.color && 'is-invalid')}
                      {...register('color')}
                    />
                    {errors.color && <div className="invalid-feedback">{errors.color.message}</div>}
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

                  <div className="col-12 col-md-6">
                    <label htmlFor="category" className="form-label">
                      Category
                    </label>
                    <input
                      id="category"
                      type="text"
                      className={clsx('form-control', errors.category && 'is-invalid')}
                      {...register('category')}
                    />
                    {errors.category && (
                      <div className="invalid-feedback">{errors.category.message}</div>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="material" className="form-label">
                      Material
                    </label>
                    <input
                      id="material"
                      type="text"
                      className={clsx('form-control', errors.material && 'is-invalid')}
                      {...register('material')}
                    />
                    {errors.material && (
                      <div className="invalid-feedback">{errors.material.message}</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-bs-dismiss="modal"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Saving...
                    </>
                  ) : mode === 'edit' ? (
                    'Update Product'
                  ) : (
                    'Create Product'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div
        className="modal fade"
        id="deleteProductModal"
        tabIndex={-1}
        aria-labelledby="deleteProductModalLabel"
        aria-hidden="true"
        ref={deleteModalRef}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="deleteProductModalLabel">
                Delete Product
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                disabled={removeState.isLoading}
              ></button>
            </div>
            <div className="modal-body">
              <p className="mb-2">
                Are you sure you want to delete this product? This action cannot be undone.
              </p>
              {deleteTarget && <p className="fw-semibold mb-0">{deleteTarget.name}</p>}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                data-bs-dismiss="modal"
                disabled={removeState.isLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={removeState.isLoading}
              >
                {removeState.isLoading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    Deleting...
                  </>
                ) : (
                  'Delete Product'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default AdminProduct
