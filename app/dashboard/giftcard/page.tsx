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
  minRecipientDenomination?: number
  maxRecipientDenomination?: number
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
  return `${currency || ''} ${Number(amount || 0).toLocaleString()}`.trim()
}

export default function GiftcardPage() {
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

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

  const selectedProduct = useMemo(() => {
    return products.find((item) => item.productId === selectedProductId) || null
  }, [products, selectedProductId])

  useEffect(() => {
    const loadCountries = async () => {
      try {
        setIsLoadingCountries(true)
        const res = await fetch(`${backendUrl}/api/giftcard/countries`)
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
        return
      }

      try {
        setIsLoadingProducts(true)
        setMessage('')

        const res = await fetch(
          `${backendUrl}/api/giftcard/products?countryCode=${encodeURIComponent(selectedCountry)}`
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
      } finally {
        setIsLoadingProducts(false)
      }
    }

    void loadProducts()
  }, [backendUrl, selectedCountry])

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
    } else {
      setUnitPrice('')
    }
  }, [selectedProduct])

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

      setIsBuying(true)
      setMessage('')

      const {
        data: { session },
      } = await supabase.auth.getSession()

      const res = await fetch(`${backendUrl}/api/giftcard/purchase`, {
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
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <ServiceBackButton />

      <div>
        <h1 className="text-3xl font-bold">Gift Cards</h1>
        <p className="mt-2 text-slate-400">
          Select a country first, then choose from the available gift cards.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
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
          <div>
            <label className="mb-2 block text-sm text-slate-300">Gift Cards</label>
            {isLoadingProducts ? (
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-300">
                Loading cards for {selectedCountry}...
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-300">
                No gift cards found for {selectedCountry}.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {products.map((product) => {
                  const active = product.productId === selectedProductId
                  const logo = product.logoUrls?.[0] || ''

                  return (
                    <button
                      key={product.productId}
                      type="button"
                      onClick={() => setSelectedProductId(product.productId)}
                      className={`rounded-xl border p-4 text-left transition ${
                        active
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-slate-700 bg-slate-800 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {logo ? (
                          <img
                            src={logo}
                            alt={product.productName}
                            className="h-12 w-12 rounded-md object-contain bg-white p-1"
                          />
                        ) : null}

                        <div className="min-w-0">
                          <p className="font-semibold text-white">{product.productName}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {product.brand?.brandName || 'Gift Card'}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {product.denominationType === 'FIXED'
                              ? `Fixed values: ${(product.fixedSenderDenominations || product.fixedRecipientDenominations || [])
                                  .slice(0, 5)
                                  .join(', ')}`
                              : `Range: ${formatMoney(
                                  product.minRecipientDenomination,
                                  product.recipientCurrencyCode
                                )} - ${formatMoney(product.maxRecipientDenomination, product.recipientCurrencyCode)}`}
                          </p>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ) : null}

        {selectedProduct ? (
          <>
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
                  onChange={(e) => setQuantity(Number(e.target.value || 1))}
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
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700"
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