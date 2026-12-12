import { useEffect, useMemo, useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import clsx from 'clsx'
import ProductCard from '../../components/product-card/ProductCard'
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
} from '../../redux/services/public.service'
import { addToCart } from '../../redux/slices/cart.slice'

const SORT_OPTIONS = [
  { value: 'latest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
]

const Home = () => {
  const dispatch = useDispatch()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('latest')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(timer)
  }, [search])

  const queryArgs = useMemo(() => {
    const args = { sort }
    if (debouncedSearch) args.search = debouncedSearch
    if (category) args.category = category
    return args
  }, [debouncedSearch, category, sort])

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetProductsQuery(queryArgs)
  const categoriesQuery = useGetCategoriesQuery()
  const featuredQuery = useGetProductsQuery({ sort: 'latest', limit: 4 })

  const products = data?.result ?? []
  const categories = categoriesQuery.data?.result ?? []
  const featured = featuredQuery.data?.result ?? []
  const hasFilters = Boolean(debouncedSearch || category)
  const showFeatured = !hasFilters && featured.length > 0

  const handleAddToCart = (product) => {
    dispatch(addToCart({ ...product, qty: 1 }))
    toast.success(`${product.name} added to cart`)
  }

  const clearFilters = () => {
    setSearch('')
    setCategory('')
    setSort('latest')
  }

  return (
    <main className="pb-5">
      <section className="home-hero text-white">
        <div className="container py-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <p className="text-uppercase small fw-semibold text-white-50 mb-2">
                New season essentials
              </p>
              <h1 className="display-5 fw-bold mb-3">
                Find products you will love, all in one place.
              </h1>
              <p className="lead text-white-50 mb-0">
                Browse the latest arrivals and add your favourites to the cart in
                a click.
              </p>
            </div>
            <div className="col-lg-5">
              <div className="input-group input-group-lg shadow-sm">
                <span className="input-group-text bg-white border-0">Search</span>
                <input
                  type="search"
                  className="form-control border-0"
                  placeholder="Search by name, brand or category"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search products"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container py-4 py-md-5">
        <div className="d-flex flex-column flex-md-row gap-3 justify-content-between align-items-md-center mb-4">
          <div>
            <h2 className="h4 mb-1">All Products</h2>
            <p className="text-muted mb-0 small">
              {isLoading
                ? 'Loading products...'
                : `${products.length} product${products.length === 1 ? '' : 's'} available`}
            </p>
          </div>

          <div className="d-flex flex-column flex-sm-row gap-2">
            <select
              className="form-select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sort products"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {showFeatured && (
          <section className="mb-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 mb-0">Featured Products</h2>
              {featuredQuery.isFetching && (
                <span className="spinner-border spinner-border-sm text-primary" role="status">
                  <span className="visually-hidden">Loading featured products</span>
                </span>
              )}
            </div>
     
          </section>
        )}

        {isError && (
          <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
            <span>{error?.data?.message || 'Unable to load products.'}</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={refetch}
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && (
          <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
            <span>Loading products...</span>
          </div>
        )}

        {!isLoading && !isError && products.length === 0 && (
          <div className="alert alert-light border text-center py-5 mb-0" role="status">
            <p className="mb-2 fw-semibold">
              {hasFilters ? 'No products match your search.' : 'No products available yet.'}
            </p>
            {hasFilters && (
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        )}

        {!isLoading && !isError && products.length > 0 && (
          <>
            {isFetching && (
              <p className={clsx('text-muted small mb-2')}>Updating results...</p>
            )}
            <div className="row g-3 g-md-4">
              {products.map((product) => (
                <div className="col-sm-4" key={product.id}>
                  <ProductCard product={product} onAddToCart={handleAddToCart} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  )
}

export default Home
