'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface VirtualNumber {
  id: string
  number: string
  country: string
  countryCode: string
  type: 'local' | 'international' | 'tollfree'
  status: 'active' | 'inactive'
  monthlyRate: number
  forwardingNumber: string
  createdDate: string
  expiryDate: string
  smsEnabled: boolean
  voiceEnabled: boolean
  faxEnabled: boolean
}

export default function VirtualNumbersPage() {
  const [numbers, setNumbers] = useState<VirtualNumber[]>([
    {
      id: '1',
      number: '+1 (555) 100-2000',
      country: 'United States',
      countryCode: 'US',
      type: 'local',
      status: 'active',
      monthlyRate: 9.99,
      forwardingNumber: '+1 (555) 123-4567',
      createdDate: '2023-06-10',
      expiryDate: '2025-06-10',
      smsEnabled: true,
      voiceEnabled: true,
      faxEnabled: false,
    },
    {
      id: '2',
      number: '+44 (208) 123-4567',
      country: 'United Kingdom',
      countryCode: 'UK',
      type: 'local',
      status: 'active',
      monthlyRate: 12.99,
      forwardingNumber: '+1 (555) 123-4567',
      createdDate: '2023-08-20',
      expiryDate: '2025-08-20',
      smsEnabled: true,
      voiceEnabled: true,
      faxEnabled: true,
    },
    {
      id: '3',
      number: '+1 (800) 555-1234',
      country: 'United States (Toll-Free)',
      countryCode: 'US',
      type: 'tollfree',
      status: 'active',
      monthlyRate: 19.99,
      forwardingNumber: '+1 (555) 987-6543',
      createdDate: '2023-10-05',
      expiryDate: '2025-10-05',
      smsEnabled: false,
      voiceEnabled: true,
      faxEnabled: true,
    },
  ])

  const [selectedCountry, setSelectedCountry] = useState('')
  const [selectedType, setSelectedType] = useState<'local' | 'international' | 'tollfree'>('local')
  const [showPurchaseForm, setShowPurchaseForm] = useState(false)

  const countries = [
    { code: 'US', name: 'United States', flag: '🇺🇸', availableNumbers: 156 },
    { code: 'UK', name: 'United Kingdom', flag: '🇬🇧', availableNumbers: 89 },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', availableNumbers: 67 },
    { code: 'AU', name: 'Australia', flag: '🇦🇺', availableNumbers: 45 },
    { code: 'DE', name: 'Germany', flag: '🇩🇪', availableNumbers: 120 },
    { code: 'FR', name: 'France', flag: '🇫🇷', availableNumbers: 98 },
  ]

  const toggleNumberStatus = (id: string) => {
    setNumbers(numbers.map(num =>
      num.id === id
        ? { ...num, status: num.status === 'active' ? 'inactive' : 'active' }
        : num
    ))
  }

  const toggleFeature = (id: string, feature: 'smsEnabled' | 'voiceEnabled' | 'faxEnabled') => {
    setNumbers(numbers.map(num =>
      num.id === id
        ? { ...num, [feature]: !num[feature] }
        : num
    ))
  }

  const totalActive = numbers.filter(n => n.status === 'active').length
  const totalMonthlyCost = numbers.reduce((sum, n) => sum + n.monthlyRate, 0)

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Virtual Numbers</h1>
          <p className="text-xs sm:text-sm text-slate-400">Manage your virtual phone numbers</p>
        </div>
        <Button
          onClick={() => setShowPurchaseForm(!showPurchaseForm)}
          className="bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm w-full sm:w-auto flex-shrink-0"
        >
          {showPurchaseForm ? 'Cancel' : '+ Add Number'}
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Active Numbers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl md:text-3xl font-bold text-white break-words">{totalActive}</div>
            <p className="text-xs text-slate-400 mt-1">Total {numbers.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Monthly Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl md:text-3xl font-bold text-white break-words">${totalMonthlyCost.toFixed(2)}</div>
            <p className="text-xs text-slate-400 mt-1">All numbers</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Countries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl md:text-3xl font-bold text-white break-words">{new Set(numbers.map(n => n.countryCode)).size}</div>
            <p className="text-xs text-slate-400 mt-1">Coverage regions</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Renewals Due</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">2</div>
            <p className="text-xs text-slate-400 mt-1">Next 90 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Purchase Number Form */}
      {showPurchaseForm && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Get a New Virtual Number</CardTitle>
            <CardDescription className="text-slate-400">Choose your number type and location</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Number Type Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">Number Type</label>
              <div className="grid grid-cols-3 gap-3">
                {(['local', 'international', 'tollfree'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      selectedType === type
                        ? 'bg-blue-600/20 border-blue-500'
                        : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-semibold text-white capitalize text-sm">{type}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {type === 'local' && 'Local numbers'}
                      {type === 'international' && 'International numbers'}
                      {type === 'tollfree' && 'Toll-free (800)'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Country Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">Select Country</label>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto">
                {countries.map((country) => (
                  <button
                    key={country.code}
                    onClick={() => setSelectedCountry(country.code)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      selectedCountry === country.code
                        ? 'bg-cyan-600/20 border-cyan-500'
                        : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xl">{country.flag}</span>
                      <div className="font-semibold text-white text-sm">{country.name}</div>
                    </div>
                    <div className="text-xs text-slate-400">{country.availableNumbers} available</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing Info */}
            {selectedCountry && (
              <div className="p-4 bg-slate-700/50 rounded-lg border border-slate-600">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-slate-300 text-sm">Monthly Fee</p>
                    <p className="text-white font-bold">
                      ${selectedType === 'tollfree' ? '19.99' : selectedType === 'international' ? '14.99' : '9.99'}/month
                    </p>
                  </div>
                  <Button className="bg-green-600 hover:bg-green-700">
                    Purchase Number
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* My Numbers */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white">My Virtual Numbers</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {numbers.map((number) => (
            <Card key={number.id} className="bg-slate-800 border-slate-700">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-white">{number.number}</p>
                      <p className="text-sm text-slate-400">{number.country}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          number.status === 'active'
                            ? 'bg-green-600/20 text-green-400 border border-green-600/50'
                            : 'bg-red-600/20 text-red-400 border border-red-600/50'
                        }`}
                      >
                        {number.status.charAt(0).toUpperCase() + number.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-700/50 p-3 rounded-lg">
                      <p className="text-xs text-slate-400">Type</p>
                      <p className="text-white font-semibold capitalize">{number.type}</p>
                    </div>
                    <div className="bg-slate-700/50 p-3 rounded-lg">
                      <p className="text-xs text-slate-400">Monthly Rate</p>
                      <p className="text-white font-semibold">${number.monthlyRate}</p>
                    </div>
                    <div className="bg-slate-700/50 p-3 rounded-lg">
                      <p className="text-xs text-slate-400">Created</p>
                      <p className="text-white font-semibold text-sm">{number.createdDate}</p>
                    </div>
                    <div className="bg-slate-700/50 p-3 rounded-lg">
                      <p className="text-xs text-slate-400">Expires</p>
                      <p className="text-white font-semibold text-sm">{number.expiryDate}</p>
                    </div>
                  </div>

                  {/* Forwarding */}
                  <div className="bg-slate-700/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-400 mb-1">Forwards To</p>
                    <p className="text-white font-semibold">{number.forwardingNumber}</p>
                  </div>

                  {/* Features */}
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-300">Features</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => toggleFeature(number.id, 'voiceEnabled')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                          number.voiceEnabled
                            ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                            : 'bg-slate-700 border-slate-600 text-slate-400'
                        }`}
                      >
                        Voice {number.voiceEnabled ? '✓' : '✗'}
                      </button>
                      <button
                        onClick={() => toggleFeature(number.id, 'smsEnabled')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                          number.smsEnabled
                            ? 'bg-green-600/20 border-green-500 text-green-300'
                            : 'bg-slate-700 border-slate-600 text-slate-400'
                        }`}
                      >
                        SMS {number.smsEnabled ? '✓' : '✗'}
                      </button>
                      <button
                        onClick={() => toggleFeature(number.id, 'faxEnabled')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                          number.faxEnabled
                            ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                            : 'bg-slate-700 border-slate-600 text-slate-400'
                        }`}
                      >
                        Fax {number.faxEnabled ? '✓' : '✗'}
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={() => toggleNumberStatus(number.id)}
                      size="sm"
                      variant="outline"
                      className={`flex-1 ${
                        number.status === 'active'
                          ? 'border-red-600/50 text-red-400 hover:bg-red-600/10'
                          : 'border-green-600/50 text-green-400 hover:bg-green-600/10'
                      }`}
                    >
                      {number.status === 'active' ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700">
                      Edit
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
