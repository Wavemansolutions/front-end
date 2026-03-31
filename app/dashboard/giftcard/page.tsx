'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'

type GiftcardCountry = {
  code: string
  label: string
}

type GiftcardProduct = {
  productId?: string | number
  id?: string | number
  productName?: string
  name?: string
  countryCode?: string
  senderFee?: number
  discountPercentage?: number
  denominationType?: string
  recipientCurrencyCode?: string
  minRecipientDenomination?: number
  maxRecipientDenomination?: number
  fixedRecipientDenominations?: number[]
  logoUrls?: string[]
}

const GIFT_CARD_COUNTRIES: GiftcardCountry[] = [
  { code: 'NG', label: 'Nigeria (NG)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'AE', label: 'United Arab Emirates (AE)' },
  { code: 'GH', label: 'Ghana (GH)' },
  { code: 'ZA', label: 'South Africa (ZA)' },
  { code: 'KE', label: 'Kenya (KE)' },
  { code: 'IN', label: 'India (IN)' },
  { code: 'FR', label: 'France (FR)' },
  { code: 'DE', label: 'Germany (DE)' },
]

function getStoredToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('telecom_token')
}

export default function GiftcardPage() {
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [countryCode, setCountryCode] = useState('NG')
  const [products, setProducts] = useState<GiftcardProduct[]>([])
  const [selectedProductId, setSelectedProductId] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [giftAmount, setGiftAmount] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Giftcard Purchase Successful')
  const [successMessage, setSuccessMessage] = useState('Your giftcard order was completed successfully.')

  useEffect(() => {
    loadProducts(countryCode)
  }, [countryCode])

  const openSuccess = (title: string, message: string) => {
    setSuccessTitle(title)
    setSuccessMessage(message)
    setSuccessOpen(true)
  }

  const loadProducts = async (country: string) => {
    try {
      setIsLoadingProducts(true)
      setMessage('')
      setProducts([])
      setSelectedProductId('')

      const res = await fetch(`${backendUrl}/api/giftcards/products/${country}`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load giftcard products')
      }

      const items = Array.isArray(data) ? data : data.products || []
      setProducts(items)
    } catch (error: any) {
      setMessage(error.message || 'Failed to load giftcard products')
    } finally {
      setIsLoadingProducts(false)
    }
  }

  const selectedProduct =
    products.find(
      (item) => String(item.productId || item.id) === selectedProductId
    ) || null

  const handleBuyGiftcard = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setMessage('You are not logged in. Please log in again.')
        return
      }

      if (!selectedProductId || !recipientEmail.trim() || !giftAmount) {
        setMessage('Select product, enter recipient email, and amount')
        return
      }

      const numericAmount = Number(giftAmount)
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        setMessage('Enter a valid amount')
        return
      }

      setIsBuying(true)

      const res = await fetch(`${backendUrl}/api/giftcards/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: Number(selectedProductId),
          recipientEmail: recipientEmail.trim(),
          amount: numericAmount,
          countryCode,
        }),
      })

      const data = await res.json()

      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Giftcard purchase failed')
      }

      setMessage(
        `Giftcard purchase successful. New balance: ₦${Number(data.balance || 0).toLocaleString()}`
      )
      openSuccess('Giftcard Purchase Successful', 'Your giftcard order was completed successfully.')
    } catch (error: any) {
      setMessage(error.message || 'Giftcard purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={successTitle}
        message={successMessage}
      />

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Giftcards</CardTitle>
          <CardDescription className="text-slate-400">
            Buy digital giftcards by country and recipient email
          </CardDescription>
        </CardHeader>
      </Card>

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Buy Giftcard</CardTitle>
          <CardDescription className="text-slate-400">
            Choose country, product, and amount
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Country Abbreviation
            </label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
            >
              {GIFT_CARD_COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Giftcard Product</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
              disabled={isLoadingProducts}
            >
              <option value="">
                {isLoadingProducts ? 'Loading products...' : 'Choose giftcard product'}
              </option>
              {products.map((item) => (
                <option key={String(item.productId || item.id)} value={String(item.productId || item.id)}>
                  {item.productName || item.name}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              <div>Product: {selectedProduct.productName || selectedProduct.name}</div>
              {selectedProduct.recipientCurrencyCode ? (
                <div>Currency: {selectedProduct.recipientCurrencyCode}</div>
              ) : null}
              {selectedProduct.denominationType ? (
                <div>Type: {selectedProduct.denominationType}</div>
              ) : null}
              {Array.isArray(selectedProduct.fixedRecipientDenominations) &&
              selectedProduct.fixedRecipientDenominations.length ? (
                <div>
                  Denominations: {selectedProduct.fixedRecipientDenominations.join(', ')}
                </div>
              ) : null}
              {selectedProduct.minRecipientDenomination ? (
                <div>
                  Range: {selectedProduct.minRecipientDenomination} - {selectedProduct.maxRecipientDenomination}
                </div>
              ) : null}
            </div>
          ) : null}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Recipient Email</label>
            <Input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="recipient@example.com"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Amount</label>
            <Input
              type="number"
              value={giftAmount}
              onChange={(e) => setGiftAmount(e.target.value)}
              placeholder="100"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button
            type="button"
            onClick={handleBuyGiftcard}
            disabled={isBuying}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying ? 'Processing...' : 'Buy Giftcard'}
          </Button>

          {message ? <div className="text-sm text-slate-300">{message}</div> : null}
        </CardContent>
      </Card>
    </div>
  )
}