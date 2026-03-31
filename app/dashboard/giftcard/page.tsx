'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'

interface GiftcardProduct {
  productId?: number
  id?: number
  productName?: string
  name?: string
  global?: boolean
  recipientCurrencyCode?: string
  senderCurrencyCode?: string
  denominationType?: string
  minSenderDenomination?: number
  maxSenderDenomination?: number
  minRecipientDenomination?: number
  maxRecipientDenomination?: number
  fixedRecipientDenominations?: number[]
  fixedSenderDenominations?: number[]
  logoUrls?: string[]
  brand?: {
    brandName?: string
    name?: string
  }
  country?: {
    isoName?: string
    name?: string
  }
}

interface PurchasedGiftcard {
  id: string
  name: string
  amount: number
  quantity: number
  email: string
  date: string
  reference: string
  raw?: any
  redemptionCode?: string
  pinCode?: string
  claimCode?: string
  cardNumber?: string
  cardPin?: string
}

function getStoredToken() {
  if (typeof window === 'undefined') return null

  return (
    localStorage.getItem('telecom_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('telecom_token') ||
    sessionStorage.getItem('token') ||
    null
  )
}

export default function GiftcardPage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [products, setProducts] = useState<GiftcardProduct[]>([])
  const [filteredProducts, setFilteredProducts] = useState<GiftcardProduct[]>([])
  const [selectedProduct, setSelectedProduct] = useState<GiftcardProduct | null>(null)

  const [search, setSearch] = useState('')
  const [countryCode, setCountryCode] = useState('NG')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [senderName, setSenderName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitPrice, setUnitPrice] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [message, setMessage] = useState('')
  const [recentOrders, setRecentOrders] = useState<PurchasedGiftcard[]>([])
  const [latestPurchase, setLatestPurchase] = useState<PurchasedGiftcard | null>(null)

  const [showSuccessFlash, setShowSuccessFlash] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Payment Successful')
  const [successSubtitle, setSuccessSubtitle] = useState('Your transaction was completed successfully.')

  useEffect(() => {
    loadProducts()
  }, [countryCode])

  useEffect(() => {
    const q = search.trim().toLowerCase()

    if (!q) {
      setFilteredProducts(products)
      return
    }

    setFilteredProducts(
      products.filter((item) => {
        const name = (item.productName || item.name || '').toLowerCase()
        const brand = (item.brand?.brandName || item.brand?.name || '').toLowerCase()
        return name.includes(q) || brand.includes(q)
      })
    )
  }, [search, products])

  const selectedProductId = useMemo(() => {
    return selectedProduct?.productId || selectedProduct?.id || null
  }, [selectedProduct])

  const availableWorthOptions = useMemo(() => {
    if (!selectedProduct) return []

    const recipient = Array.isArray(selectedProduct.fixedRecipientDenominations)
      ? selectedProduct.fixedRecipientDenominations
      : []

    const sender = Array.isArray(selectedProduct.fixedSenderDenominations)
      ? selectedProduct.fixedSenderDenominations
      : []

    const merged = [...recipient, ...sender]
      .map((value) => Number(value))
      .filter((value) => !Number.isNaN(value) && value > 0)

    return Array.from(new Set(merged)).sort((a, b) => a - b)
  }, [selectedProduct])

  const loadProducts = async () => {
    try {
      if (!countryCode || countryCode.length !== 2) {
        setMessage('Enter a valid 2-letter country code like NG or US')
        return
      }

      setIsLoading(true)
      setMessage('Loading gift cards...')

      const res = await fetch(
        `${backendUrl}/api/giftcards/products?countryCode=${encodeURIComponent(countryCode)}`
      )
      const data = await res.json()

      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Failed to load gift cards')
      }

      const productList = Array.isArray(data) ? data : []
      setProducts(productList)
      setFilteredProducts(productList)
      setMessage(productList.length ? 'Gift cards loaded' : `No gift cards found for ${countryCode}`)
    } catch (error: any) {
      setMessage(error.message || 'Failed to load gift cards')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelectProduct = (product: GiftcardProduct) => {
    setSelectedProduct(product)
    setMessage(`Selected: ${product.productName || product.name}`)

    const firstWorth =
      (Array.isArray(product.fixedRecipientDenominations) && product.fixedRecipientDenominations[0]) ||
      (Array.isArray(product.fixedSenderDenominations) && product.fixedSenderDenominations[0]) ||
      product.minRecipientDenomination ||
      product.minSenderDenomination ||
      10

    setUnitPrice(String(firstWorth))
  }

  const handlePurchase = async () => {
    try {
      const token = getStoredToken()

      if (!token) {
        setMessage('You are not logged in. Please log in again.')
        return
      }

      if (!selectedProductId) {
        setMessage('Select a gift card product first')
        return
      }

      if (!unitPrice || Number(unitPrice) <= 0) {
        setMessage('Choose a valid card worth')
        return
      }

      if (!quantity || Number(quantity) <= 0) {
        setMessage('Enter a valid quantity')
        return
      }

      setIsBuying(true)
      setMessage('Processing gift card purchase...')

      const res = await fetch(`${backendUrl}/api/giftcards/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: Number(selectedProductId),
          quantity: Number(quantity),
          unitPrice: Number(unitPrice),
          recipientEmail: recipientEmail || undefined,
          recipientName: recipientName || undefined,
          senderName: senderName || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok || data.success !== true) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Gift card purchase failed')
      }

      const raw = data.reloadly || {}
      const cards = raw.cards || raw.card || []
      const firstCard = Array.isArray(cards) ? cards[0] : cards

      const purchased: PurchasedGiftcard = {
        id: data.reference,
        reference: data.reference,
        name: selectedProduct?.productName || selectedProduct?.name || 'Gift Card',
        amount: Number(unitPrice) * Number(quantity),
        quantity: Number(quantity),
        email: recipientEmail,
        date: new Date().toISOString().split('T')[0],
        raw,
        redemptionCode:
          firstCard?.redemptionCode ||
          raw?.redemptionCode ||
          raw?.redemption_code,
        pinCode:
          firstCard?.pinCode ||
          raw?.pinCode ||
          raw?.pin_code,
        claimCode:
          firstCard?.claimCode ||
          raw?.claimCode,
        cardNumber:
          firstCard?.cardNumber ||
          raw?.cardNumber,
        cardPin:
          firstCard?.cardPin ||
          raw?.cardPin,
      }

      setLatestPurchase(purchased)
      setRecentOrders((prev) => [purchased, ...prev])
      setMessage(`Gift card purchase successful. New balance: ₦${data.balance}`)

      setSuccessTitle('Gift Card Purchased')
      setSuccessSubtitle('Your gift card order was completed successfully.')
      setShowSuccessFlash(true)

      setRecipientEmail('')
      setRecipientName('')
      setSenderName('')
      setQuantity('1')
    } catch (error: any) {
      setMessage(error.message || 'Gift card purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  return (
    <div className="p-8 space-y-8">
      <TransactionSuccessFlash
        open={showSuccessFlash}
        title={successTitle}
        subtitle={successSubtitle}
        onClose={() => setShowSuccessFlash(false)}
      />

      <div>
        <h1 className="text-4xl font-bold text-white mb-2">Gift Cards</h1>
        <p className="text-slate-400">Browse and buy gift cards with your wallet balance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Gift Card Catalog</CardTitle>
              <CardDescription className="text-slate-400">
                Select a country, browse products, then purchase
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Country Code
                  </label>
                  <Input
                    value={countryCode}
                    onChange={(e) =>
                      setCountryCode(
                        e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2)
                      )
                    }
                    placeholder="NG"
                    maxLength={2}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Search Product
                  </label>
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Amazon, Steam, iTunes..."
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={loadProducts}
                  disabled={isLoading}
                  className="bg-slate-700 hover:bg-slate-600 text-white"
                >
                  {isLoading ? 'Loading...' : 'Reload Products'}
                </Button>
              </div>

              {message && (
                <div className="p-3 rounded bg-slate-700 text-slate-200 border border-slate-600">
                  {message}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-auto">
                {filteredProducts.map((product) => {
                  const id = product.productId || product.id
                  const name = product.productName || product.name || 'Unnamed Product'
                  const brand = product.brand?.brandName || product.brand?.name || ''
                  const logo = product.logoUrls?.[0]

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectProduct(product)}
                      className={`text-left rounded-lg border p-4 transition ${
                        selectedProductId === id
                          ? 'border-blue-500 bg-blue-600/10'
                          : 'border-slate-700 bg-slate-800 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {logo ? (
                          <img src={logo} alt={name} className="w-12 h-12 rounded object-contain bg-white" />
                        ) : (
                          <div className="w-12 h-12 rounded bg-slate-700" />
                        )}

                        <div className="min-w-0">
                          <div className="text-white font-medium">{name}</div>
                          <div className="text-slate-400 text-sm">{brand}</div>
                          <div className="text-slate-500 text-xs mt-1">
                            {product.recipientCurrencyCode || product.senderCurrencyCode || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Purchase Gift Card</CardTitle>
              <CardDescription className="text-slate-400">
                Selected product: {selectedProduct?.productName || selectedProduct?.name || 'None'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {availableWorthOptions.length > 0 ? (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Card Worth
                  </label>
                  <select
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
                  >
                    <option value="">Choose card worth</option>
                    {availableWorthOptions.map((value) => (
                      <option key={value} value={String(value)}>
                        {selectedProduct?.recipientCurrencyCode || selectedProduct?.senderCurrencyCode || '$'} {value}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Card Worth
                  </label>
                  <Input
                    type="number"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder="10"
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Quantity
                </label>
                <Input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="1"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Recipient Email
                  </label>
                  <Input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="recipient@email.com"
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Recipient Name
                  </label>
                  <Input
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Recipient Name"
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Sender Name
                </label>
                <Input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your Name"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              <Button
                onClick={handlePurchase}
                disabled={!selectedProductId || !unitPrice || !quantity || isBuying}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-6"
              >
                {isBuying ? 'Processing...' : `Buy Gift Card`}
              </Button>
            </CardContent>
          </Card>

          {latestPurchase && (
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Latest Purchased Card</CardTitle>
                <CardDescription className="text-slate-400">
                  Save these details safely
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="text-white"><strong>Product:</strong> {latestPurchase.name}</div>
                <div className="text-white"><strong>Reference:</strong> {latestPurchase.reference}</div>
                {latestPurchase.redemptionCode && (
                  <div className="text-green-300"><strong>Redemption Code:</strong> {latestPurchase.redemptionCode}</div>
                )}
                {latestPurchase.pinCode && (
                  <div className="text-green-300"><strong>PIN:</strong> {latestPurchase.pinCode}</div>
                )}
                {latestPurchase.claimCode && (
                  <div className="text-green-300"><strong>Claim Code:</strong> {latestPurchase.claimCode}</div>
                )}
                {latestPurchase.cardNumber && (
                  <div className="text-green-300"><strong>Card Number:</strong> {latestPurchase.cardNumber}</div>
                )}
                {latestPurchase.cardPin && (
                  <div className="text-green-300"><strong>Card PIN:</strong> {latestPurchase.cardPin}</div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Purchased Gift Cards</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentOrders.length === 0 ? (
                <p className="text-slate-400 text-sm">No gift card orders yet</p>
              ) : (
                recentOrders.map((item) => (
                  <div key={item.id} className="p-3 rounded bg-slate-700 border border-slate-600">
                    <div className="text-white font-medium">{item.name}</div>
                    <div className="text-slate-400 text-sm">₦{item.amount}</div>
                    <div className="text-slate-400 text-xs">{item.email || 'No email'}</div>
                    <div className="text-slate-400 text-xs">{item.date}</div>
                    {item.redemptionCode && (
                      <div className="text-green-400 text-xs mt-1">Code: {item.redemptionCode}</div>
                    )}
                    {item.pinCode && (
                      <div className="text-green-400 text-xs">PIN: {item.pinCode}</div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}