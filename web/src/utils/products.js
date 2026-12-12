export const IMAGE_PLACEHOLDER =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#e9ecef"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" fill="#6c757d">No image</text></svg>',
  )

// Keep these in sync with api/controller/public.controller.js
export const SHIPPING_FEE = 49
export const FREE_SHIPPING_THRESHOLD = 1000

export const formatPrice = (value) => {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '-'
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export const getShipping = (subtotal) =>
  subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD ? SHIPPING_FEE : 0

export const handleImageError = (event) => {
  event.currentTarget.onerror = null
  event.currentTarget.src = IMAGE_PLACEHOLDER
}

export const productSummary = (product) =>
  [product?.brand, product?.category, product?.material, product?.size]
    .filter(Boolean)
    .join(' · ')
