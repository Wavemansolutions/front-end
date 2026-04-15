'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import ServiceBackButton from '@/components/dashboard/service-back-button'

type GiftcardCountry = {
  isoName: string
  name: string
  flagUrl?: string
  currencyCode?: string
}

type GiftcardProduct = {
  productId: number
  productName: string
  global: boolean
  senderFee?: number
  discountPercentage?: number
  denominationType?: 'FIXED' | 'RANGE' | string
  recipientCurrencyCode?: string
  senderCurrencyCode?: string
  minRecipientDenomination?: number
  maxRecipientDenomination?: number
  minSenderDenomination?: number
  maxSenderDenomination?: number
  logoUrls?: string[]
  brand?: {
    brandId?: number
    brandName?: string
  }
  country?: {
    isoName?: string
    name?: string
  }
  fixedRecipientDenominations?: number[]
  fixedSenderDenominations?: number[]
}

function formatMoney(amount?: number | null, currency?: string | null) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return currency || ''
  }

  return `${currency || ''} ${Number(amount).toLocaleString()}`.trim()
}

function getBrandName(product: GiftcardProduct) {
  return product.brand?.brandName?.trim() || product.productName?.trim() || 'Other Brands'
}

export default function GiftcardPage() {
  const supabase = createClient()
  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '')

  const [countries, setCountries] = useState<GiftcardCountry[]>([])
  const [selectedCountry, setSelectedCountry] = useState('')
  const [products, setProducts] = useState<GiftcardProduct[]>([])
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [recipientEmail, setRecipientEmail] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [unitPrice, setUnitPrice] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingCountries, setIsLoadingCountries] = useState(false)
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [openBrands, setOpenBrands] = useState<Record<string, boolean>>({})

  const selectedProduct = useMemo(() => {
    return products.find((item) => item.productId === selectedProductId) || null
  }, [products, selectedProductId])

  const selectedCountryDetails = useMemo(() => {
    return countries.find((country) => country.isoName === selectedCountry) || null
  }, [countries, selectedCountry])

  const groupedProducts = useMemo(() => {
    const groups = new Map<string, GiftcardProduct[]>()

    for (const product of products) {
      const key = getBrandName(product)
      const existing = groups.get(key) || []
      existing.push(product)
      groups.set(key, existing)
    }

    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([brandName, items]) => ({
        brandName,
        products: items.sort((a, b) => String(a.productName || '').localeCompare(String(b.productName || ''))),
      }))
  }, [products])

  useEffect(() => {
    const loadCountries = async () => {
      try {
        setIsLoadingCountries(true)
        setMessage('')

        const res = await fetch(`${backendUrl}/api/giftcards/countries`, {
          cache: 'no-store',
        })
        const data = await res.json()

        if (!res.ok) throw new Error(data.error || 'Failed to load countries')

        setCountries(Array.isArray(data.countries) ? data.countries : [])
      } catch (error: any) {
        setMessage(error.message || 'Failed to load countries')
      } finally {
        setIsLoadingCountries(false)
      }
    }

    const loadEmail = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user?.email) {
        setRecipientEmail(session.user.email)
      }

      const fullName =
        `${session?.user?.user_metadata?.first_name || ''} ${session?.user?.user_metadata?.last_name || ''}`.trim()

      if (fullName) {
        setRecipientName(fullName)
      }
    }

    void loadCountries()
    void loadEmail()
  }, [backendUrl, supabase])

  useEffect(() => {
    const loadProducts = async () => {
      if (!selectedCountry) {
        setProducts([])
        setSelectedProductId(null)
        setUnitPrice('')
        setOpenBrands({})
        return
      }

      try {
        setIsLoadingProducts(true)
        setMessage('')
        setProducts([])
        setSelectedProductId(null)
        setUnitPrice('')
        setOpenBrands({})

        const res = await fetch(
          `${backendUrl}/api/giftcards/products?countryCode=${encodeURIComponent(selectedCountry)}`,
          {
            cache: 'no-store',
          }
        )
        const data = await res.json()

        if (!res.ok) throw new Error(data.error || 'Failed to load gift card products')

        const rows = Array.isArray(data.products) ? data.products : []
        setProducts(rows)
        setSelectedProductId(rows[0]?.productId || null)
      } catch (error: any) {
        setMessage(error.message || 'Failed to load gift card products')
        setProducts([])
        setSelectedProductId(null)
        setOpenBrands({})
      } finally {
        setIsLoadingProducts(false)
      }
    }

    void loadProducts()
  }, [backendUrl, selectedCountry])

  useEffect(() => {
    if (groupedProducts.length === 0) {
      setOpenBrands({})
      return
    }

    setOpenBrands((current) => {
      const validBrands = new Set(groupedProducts.map((group) => group.brandName))
      const next: Record<string, boolean> = {}

      for (const brandName of Object.keys(current)) {
        if (validBrands.has(brandName)) {
          next[brandName] = current[brandName]
        }
      }

      const hasOpenBrand = Object.values(next).some(Boolean)
      if (!hasOpenBrand && groupedProducts[0]) {
        next[groupedProducts[0].brandName] = true
      }

      return next
    })
  }, [groupedProducts])

  useEffect(() => {
    if (!selectedProduct) {
      setUnitPrice('')
      return
    }

    if (selectedProduct.denominationType === 'FIXED') {
      const fixed =
        selectedProduct.fixedSenderDenominations?.[0] ??
        selectedProduct.fixedRecipientDenominations?.[0] ??
        0

      setUnitPrice(fixed ? String(fixed) : '')
      return
    }

    setUnitPrice('')
  }, [selectedProduct])

  const toggleBrand = (brandName: string) => {
    setOpenBrands((current) => ({
      ...current,
      [brandName]: !current[brandName],
    }))
  }

  const handleSelectProduct = (product: GiftcardProduct) => {
    setSelectedProductId(product.productId)
    const brandName = getBrandName(product)
    setOpenBrands((current) => ({
      ...current,
      [brandName]: true,
    }))
  }

  const handlePurchase = async () => {
    try {
      if (!selectedProduct) {
        setMessage('Select a gift card')
        return
      }

      if (!recipientEmail.trim()) {
        setMessage('Enter recipient email')
        return
      }

      if (!recipientName.trim()) {
        setMessage('Enter recipient name')
        return
      }

      const price = Number(unitPrice)
      if (!price || Number.isNaN(price) || price <= 0) {
        setMessage('Enter a valid amount')
        return
      }

      if (
        selectedProduct.denominationType !== 'FIXED' &&
        selectedProduct.minRecipientDenomination !== undefined &&
        selectedProduct.maxRecipientDenomination !== undefined &&
        (price < Number(selectedProduct.minRecipientDenomination) || price > Number(selectedProduct.maxRecipientDenomination))
      ) {
        setMessage(
          `Amount must be between ${formatMoney(
            selectedProduct.minRecipientDenomination,
            selectedProduct.recipientCurrencyCode
          )} and ${formatMoney(selectedProduct.maxRecipientDenomination, selectedProduct.recipientCurrencyCode)}`
        )
        return
      }

      setIsBuying(true)
      setMessage('')

      const {
        data: { session },
      } = await supabase.auth.getSession()

      const res = await fetch(`${backendUrl}/api/giftcards/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({
          productId: selectedProduct.productId,
          quantity,
          unitPrice: price,
          recipientEmail: recipientEmail.trim(),
          recipientName: recipientName.trim(),
        }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Gift card purchase failed')

      setMessage(`Gift card purchased successfully. Ref: ${data.reference}`)
    } catch (error: any) {
      setMessage(error.message || 'Gift card purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  return (
    <div className="space-y-6 p-4 text-white sm:p-6 md:p-8">
      <ServiceBackButton />

      <div>
        <h1 className="text-3xl font-bold">Gift Cards</h1>
        <p className="mt-2 text-slate-400">
          Select a country first, then open a gift card company to view the available cards under that brand.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div>
          <label className="mb-2 block text-sm text-slate-300">Country</label>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
          >
            <option value="">{isLoadingCountries ? 'Loading countries...' : 'Select country'}</option>
            {countries.map((country) => (
              <option key={country.isoName} value={country.isoName}>
                {country.name} ({country.isoName})
              </option>
            ))}
          </select>
        </div>

        {selectedCountry ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
            <p className="text-sm text-slate-300">
              {selectedCountryDetails?.name || selectedCountry} gift card companies: {groupedProducts.length.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Total available products: {products.length.toLocaleString()}
            </p>
          </div>
        ) : null}

        {selectedCountry ? (
          <div>
            <label className="mb-3 block text-sm text-slate-300">Gift Card Companies</label>
            {isLoadingProducts ? (
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-300">
                Loading cards for {selectedCountry}...
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-300">
                No gift cards found for {selectedCountry}.
              </div>
            ) : (
              <div className="space-y-3">
                {groupedProducts.map((group) => {
                  const isOpen = Boolean(openBrands[group.brandName])

                  return (
                    <div key={group.brandName} className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800/70">
                      <button
                        type="button"
                        onClick={() => toggleBrand(group.brandName)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-slate-700/50"
                      >
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-semibold text-white sm:text-lg">{group.brandName}</h2>
                          <p className="mt-1 text-xs text-slate-400">
                            {group.products.length} item{group.products.length > 1 ? 's' : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="rounded-full border border-slate-600 px-3 py-1 text-xs text-slate-300">
                            {isOpen ? 'Hide' : 'Show'}
                          </span>
                          <span className={`text-lg text-slate-300 transition ${isOpen ? 'rotate-180' : ''}`}>
                            ▾
                          </span>
                        </div>
                      </button>

                      {isOpen ? (
                        <div className="border-t border-slate-700 p-4">
                          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {group.products.map((product) => {
                              const active = product.productId === selectedProductId
                              const logo = product.logoUrls?.[0] || ''
                              const fixedValues = product.fixedSenderDenominations || product.fixedRecipientDenominations || []

                              return (
                                <button
                                  key={product.productId}
                                  type="button"
                                  onClick={() => handleSelectProduct(product)}
                                  className={`rounded-xl border p-4 text-left transition ${
                                    active
                                      ? 'border-blue-500 bg-blue-500/10'
                                      : 'border-slate-700 bg-slate-900 hover:border-slate-500'
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    {logo ? (
                                      <img
                                        src={logo}
                                        alt={product.productName}
                                        className="h-12 w-12 rounded-md bg-white p-1 object-contain"
                                      />
                                    ) : (
                                      <div className="flex h-12 w-12 items-center justify-center rounded-md bg-slate-700 text-xs font-bold text-white">
                                        {getBrandName(product).slice(0, 2).toUpperCase()}
                                      </div>
                                    )}

                                    <div className="min-w-0 flex-1">
                                      <p className="truncate font-semibold text-white">{product.productName}</p>
                                      <p className="mt-1 text-xs text-slate-400">{getBrandName(product)}</p>
                                      <p className="mt-2 text-xs text-slate-400">
                                        {product.denominationType === 'FIXED'
                                          ? `Fixed values: ${fixedValues.slice(0, 6).join(', ')}`
                                          : `Range: ${formatMoney(
                                              product.minRecipientDenomination,
                                              product.recipientCurrencyCode
                                            )} - ${formatMoney(
                                              product.maxRecipientDenomination,
                                              product.recipientCurrencyCode
                                            )}`}
                                      </p>
                                    </div>
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : null}

        {selectedProduct ? (
          <>
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 text-sm text-slate-200">
              <p className="font-semibold text-white">Selected: {selectedProduct.productName}</p>
              <p className="mt-1 text-slate-300">Brand: {getBrandName(selectedProduct)}</p>
              <p className="mt-1 text-slate-300">
                {selectedProduct.denominationType === 'FIXED'
                  ? `Available values: ${(
                      selectedProduct.fixedSenderDenominations || selectedProduct.fixedRecipientDenominations || []
                    )
                      .slice(0, 10)
                      .join(', ')}`
                  : `Allowed range: ${formatMoney(
                      selectedProduct.minRecipientDenomination,
                      selectedProduct.recipientCurrencyCode
                    )} - ${formatMoney(selectedProduct.maxRecipientDenomination, selectedProduct.recipientCurrencyCode)}`}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Recipient Email</label>
              <input
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Recipient Name</label>
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-slate-300">Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value || 1)))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">Amount</label>
                <input
                  type="number"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  disabled={selectedProduct.denominationType === 'FIXED'}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 disabled:opacity-60"
                  placeholder="Enter amount"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handlePurchase}
              disabled={isBuying}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {isBuying ? 'Processing...' : 'Buy Gift Card'}
            </button>
          </>
        ) : null}

        {message ? (
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-200">
            {message}
          </div>
        ) : null}
      </div>
    </div>
  )
}
