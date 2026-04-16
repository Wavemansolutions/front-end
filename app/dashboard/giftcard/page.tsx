'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useServiceStatus } from '@/lib/services/status'
import ServiceBlocked from '@/components/services/service-blocked'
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

type GiftcardQuote = {
  usdValue: number
  quantity: number
  ratePerUsdNgn: number
  baseUnitNgn: number
  markupType: 'flat' | 'percent'
  markupValue: number
  markupUnitNgn: number
  unitNgn: number
  totalNgn: number
}

function formatMoney(amount?: number | null, currency?: string | null) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return currency || ''
  }

  return `${currency || ''} ${Number(amount).toLocaleString()}`.trim()
}

function formatNaira(amount?: number | null) {
  return `₦${Number(amount || 0).toLocaleString()}`
}

function getBrandName(product: GiftcardProduct) {
  return product.brand?.brandName?.trim() || product.productName?.trim() || 'Other Brands'
}

function getAllowedDenominations(product: GiftcardProduct) {
  const source = product.fixedSenderDenominations?.length
    ? product.fixedSenderDenominations
    : product.fixedRecipientDenominations?.length
      ? product.fixedRecipientDenominations
      : []

  return Array.from(new Set(source.map((value) => Number(value)).filter((value) => Number.isFinite(value) && value > 0))).sort(
    (a, b) => a - b
  )
}

export default function GiftcardPage() {
  const serviceState = useServiceStatus('giftcard')
  const supabase = createClient()
  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '')

  const [countries, setCountries] = useState<GiftcardCountry[]>([])
  const [selectedCountry, setSelectedCountry] = useState('')
  const [products, setProducts] = useState<GiftcardProduct[]>([])
  const [selectedBrand, setSelectedBrand] = useState('')
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [recipientEmail, setRecipientEmail] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [selectedDenomination, setSelectedDenomination] = useState('')
  const [customAmount, setCustomAmount] = useState('')
  const [quote, setQuote] = useState<GiftcardQuote | null>(null)
  const [message, setMessage] = useState('')
  const [isLoadingCountries, setIsLoadingCountries] = useState(false)
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const [isLoadingQuote, setIsLoadingQuote] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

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

  const selectedBrandProducts = useMemo(() => {
    return groupedProducts.find((group) => group.brandName === selectedBrand)?.products || []
  }, [groupedProducts, selectedBrand])

  const selectedProduct = useMemo(() => {
    return selectedBrandProducts.find((item) => item.productId === selectedProductId) || null
  }, [selectedBrandProducts, selectedProductId])

  const allowedDenominations = useMemo(() => {
    return selectedProduct ? getAllowedDenominations(selectedProduct) : []
  }, [selectedProduct])

  const currentUsdValue = useMemo(() => {
    if (!selectedProduct) return 0

    if (selectedProduct.denominationType === 'FIXED') {
      return Number(selectedDenomination || 0)
    }

    return Number(customAmount || 0)
  }, [customAmount, selectedDenomination, selectedProduct])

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

    const loadUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user?.email) {
        setRecipientEmail(session.user.email)
      }

      const fullName = `${session?.user?.user_metadata?.first_name || ''} ${session?.user?.user_metadata?.last_name || ''}`.trim()

      if (fullName) {
        setRecipientName(fullName)
      }
    }

    void loadCountries()
    void loadUser()
  }, [backendUrl, supabase])

  useEffect(() => {
    const loadProducts = async () => {
      if (!selectedCountry) {
        setProducts([])
        setSelectedBrand('')
        setSelectedProductId(null)
        setSelectedDenomination('')
        setCustomAmount('')
        setQuote(null)
        return
      }

      try {
        setIsLoadingProducts(true)
        setMessage('')
        setProducts([])
        setSelectedBrand('')
        setSelectedProductId(null)
        setSelectedDenomination('')
        setCustomAmount('')
        setQuote(null)

        const res = await fetch(`${backendUrl}/api/giftcards/products?countryCode=${encodeURIComponent(selectedCountry)}`, {
          cache: 'no-store',
        })
        const data = await res.json()

        if (!res.ok) throw new Error(data.error || 'Failed to load gift card products')

        setProducts(Array.isArray(data.products) ? data.products : [])
      } catch (error: any) {
        setMessage(error.message || 'Failed to load gift card products')
        setProducts([])
      } finally {
        setIsLoadingProducts(false)
      }
    }

    void loadProducts()
  }, [backendUrl, selectedCountry])

  useEffect(() => {
    if (groupedProducts.length === 0) {
      setSelectedBrand('')
      setSelectedProductId(null)
      return
    }

    setSelectedBrand((current) => {
      if (current && groupedProducts.some((group) => group.brandName === current)) {
        return current
      }
      return groupedProducts[0].brandName
    })
  }, [groupedProducts])

  useEffect(() => {
    if (selectedBrandProducts.length === 0) {
      setSelectedProductId(null)
      return
    }

    setSelectedProductId((current) => {
      if (current && selectedBrandProducts.some((product) => product.productId === current)) {
        return current
      }
      return selectedBrandProducts[0].productId
    })
  }, [selectedBrandProducts])

  useEffect(() => {
    if (!selectedProduct) {
      setSelectedDenomination('')
      setCustomAmount('')
      setQuote(null)
      return
    }

    if (selectedProduct.denominationType === 'FIXED') {
      const first = getAllowedDenominations(selectedProduct)[0]
      setSelectedDenomination(first ? String(first) : '')
      setCustomAmount('')
      setQuote(null)
      return
    }

    setSelectedDenomination('')
    setCustomAmount('')
    setQuote(null)
  }, [selectedProduct])

  useEffect(() => {
    const loadQuote = async () => {
      if (!selectedProduct || !currentUsdValue || currentUsdValue <= 0 || !Number.isFinite(currentUsdValue)) {
        setQuote(null)
        return
      }

      try {
        setIsLoadingQuote(true)
        const res = await fetch(
          `${backendUrl}/api/giftcards/quote?productId=${selectedProduct.productId}&usdValue=${currentUsdValue}&quantity=${quantity}`,
          { cache: 'no-store' }
        )
        const data = await res.json()

        if (!res.ok) throw new Error(data.error || 'Failed to calculate amount')

        setQuote(data.quote || null)
      } catch (error: any) {
        setQuote(null)
        setMessage(error.message || 'Failed to calculate amount')
      } finally {
        setIsLoadingQuote(false)
      }
    }

    setMessage('')
    void loadQuote()
  }, [backendUrl, currentUsdValue, quantity, selectedProduct])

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

      if (!currentUsdValue || currentUsdValue <= 0) {
        setMessage('Select or enter a valid gift card amount')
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
          usdValue: currentUsdValue,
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

  if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return <ServiceBlocked title="Giftcard" status={serviceState.status} reason={serviceState.reason} />
  }

  return (
    <div className="space-y-6 p-4 text-white sm:p-6 md:p-8">
      <ServiceBackButton />

      <div>
        <h1 className="text-3xl font-bold">Gift Cards</h1>
        <p className="mt-2 text-slate-400">
          Select country, company, card, and value. Your total amount in naira updates automatically.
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
          <>
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
              <p className="text-sm text-slate-300">
                {selectedCountryDetails?.name || selectedCountry} companies: {groupedProducts.length.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-400">Total available products: {products.length.toLocaleString()}</p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Company</label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                disabled={isLoadingProducts || groupedProducts.length === 0}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 disabled:opacity-60"
              >
                <option value="">
                  {isLoadingProducts
                    ? `Loading companies for ${selectedCountry}...`
                    : groupedProducts.length === 0
                      ? 'No companies found'
                      : 'Select company'}
                </option>
                {groupedProducts.map((group) => (
                  <option key={group.brandName} value={group.brandName}>
                    {group.brandName} ({group.products.length})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Gift Card</label>
              <select
                value={selectedProductId ?? ''}
                onChange={(e) => setSelectedProductId(Number(e.target.value) || null)}
                disabled={!selectedBrand || selectedBrandProducts.length === 0}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 disabled:opacity-60"
              >
                <option value="">
                  {!selectedBrand
                    ? 'Select company first'
                    : selectedBrandProducts.length === 0
                      ? 'No gift cards found'
                      : 'Select gift card'}
                </option>
                {selectedBrandProducts.map((product) => (
                  <option key={product.productId} value={product.productId}>
                    {product.productName}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : null}

        {selectedProduct ? (
          <>
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 text-sm text-slate-200">
              <div className="flex items-start gap-3">
                {selectedProduct.logoUrls?.[0] ? (
                  <img
                    src={selectedProduct.logoUrls[0]}
                    alt={selectedProduct.productName}
                    className="h-14 w-14 rounded-md bg-white p-1 object-contain"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-md bg-slate-700 text-sm font-bold text-white">
                    {getBrandName(selectedProduct).slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">Selected: {selectedProduct.productName}</p>
                  <p className="mt-1 text-slate-300">Company: {getBrandName(selectedProduct)}</p>
                  <p className="mt-1 text-slate-300">
                    {selectedProduct.denominationType === 'FIXED'
                      ? `Available values: ${allowedDenominations.join(', ')}`
                      : `Allowed range: ${formatMoney(
                          selectedProduct.minSenderDenomination ?? selectedProduct.minRecipientDenomination,
                          selectedProduct.senderCurrencyCode || selectedProduct.recipientCurrencyCode || 'USD'
                        )} - ${formatMoney(
                          selectedProduct.maxSenderDenomination ?? selectedProduct.maxRecipientDenomination,
                          selectedProduct.senderCurrencyCode || selectedProduct.recipientCurrencyCode || 'USD'
                        )}`}
                  </p>
                </div>
              </div>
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

              {selectedProduct.denominationType === 'FIXED' ? (
                <div>
                  <label className="mb-2 block text-sm text-slate-300">Gift Card Value ($)</label>
                  <select
                    value={selectedDenomination}
                    onChange={(e) => setSelectedDenomination(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
                  >
                    <option value="">Select value</option>
                    {allowedDenominations.map((amount) => (
                      <option key={amount} value={amount}>
                        ${amount}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-2 block text-sm text-slate-300">Gift Card Value ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
                    placeholder="Enter amount"
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="text-sm font-medium text-emerald-300">Total Amount to Pay</div>

              {isLoadingQuote ? (
                <div className="mt-2 text-sm text-slate-300">Calculating amount...</div>
              ) : quote ? (
                <div className="mt-3 space-y-2 text-sm text-slate-200">
                  <div className="flex items-center justify-between gap-4">
                    <span>Selected value</span>
                    <span>${quote.usdValue.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span>1 USD rate</span>
                    <span>{formatNaira(quote.ratePerUsdNgn)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span>Base amount per card</span>
                    <span>{formatNaira(quote.baseUnitNgn)}</span>
                  </div>
                  {quote.markupUnitNgn > 0 ? (
                    <div className="flex items-center justify-between gap-4">
                      <span>
                        Admin markup {quote.markupType === 'percent' ? `(${quote.markupValue}%)` : '(flat)'}
                      </span>
                      <span>{formatNaira(quote.markupUnitNgn)}</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-4">
                    <span>Unit price in naira</span>
                    <span>{formatNaira(quote.unitNgn)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span>Quantity</span>
                    <span>{quote.quantity}</span>
                  </div>
                  <div className="border-t border-emerald-500/20 pt-2 flex items-center justify-between gap-4 text-base font-semibold text-white">
                    <span>Total to charge</span>
                    <span>{formatNaira(quote.totalNgn)}</span>
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-sm text-slate-300">Select a valid value to see the total amount in naira.</div>
              )}
            </div>

            <button
              type="button"
              onClick={handlePurchase}
              disabled={isBuying || !quote}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {isBuying ? 'Processing...' : quote ? `Buy for ${formatNaira(quote.totalNgn)}` : 'Buy Gift Card'}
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
