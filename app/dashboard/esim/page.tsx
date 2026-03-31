'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface EsimPlan {
  id: string
  country: string
  carrier: string
  dataAmount: string
  validity: string
  price: number
  coverage: string[]
}

interface ActiveEsim {
  id: string
  iccid: string
  phoneNumber: string
  country: string
  carrier: string
  dataUsed: number
  dataTotal: number
  validity: string
  status: 'active' | 'inactive' | 'expired'
  activatedDate: string
}

export default function EsimPage() {
  const [activeEsims, setActiveEsims] = useState<ActiveEsim[]>([
    {
      id: '1',
      iccid: '8914*****12345',
      phoneNumber: '+44 7700 900001',
      country: 'United Kingdom',
      carrier: 'Vodafone',
      dataUsed: 2.5,
      dataTotal: 10,
      validity: '30 days',
      status: 'active',
      activatedDate: '2024-01-25',
    },
    {
      id: '2',
      iccid: '8914*****12346',
      phoneNumber: '+33 6 12 34 56 78',
      country: 'France',
      carrier: 'Orange',
      dataUsed: 5.2,
      dataTotal: 15,
      validity: '60 days',
      status: 'active',
      activatedDate: '2024-01-20',
    },
    {
      id: '3',
      iccid: '8914*****12347',
      phoneNumber: '+1 (555) 456-7890',
      country: 'United States',
      carrier: 'AT&T',
      dataUsed: 0,
      dataTotal: 20,
      validity: '7 days',
      status: 'inactive',
      activatedDate: '2024-02-10',
    },
  ])

  const [esimPlans] = useState<EsimPlan[]>([
    { id: '1', country: 'United Kingdom', carrier: 'Vodafone', dataAmount: '10 GB', validity: '30 days', price: 29.99, coverage: ['4G', '5G'] },
    { id: '2', country: 'France', carrier: 'Orange', dataAmount: '15 GB', validity: '60 days', price: 39.99, coverage: ['4G', '5G'] },
    { id: '3', country: 'Germany', carrier: 'Telekom', dataAmount: '12 GB', validity: '30 days', price: 34.99, coverage: ['4G', '5G', 'WiFi'] },
    { id: '4', country: 'Italy', carrier: 'TIM', dataAmount: '8 GB', validity: '30 days', price: 24.99, coverage: ['4G'] },
    { id: '5', country: 'Spain', carrier: 'Movistar', dataAmount: '10 GB', validity: '30 days', price: 27.99, coverage: ['4G', '5G'] },
    { id: '6', country: 'Japan', carrier: 'SoftBank', dataAmount: '20 GB', validity: '30 days', price: 49.99, coverage: ['4G', '5G'] },
  ])

  const [deactivatingId, setDeactivatingId] = useState<string | null>(null)

  const toggleStatus = (id: string) => {
    setDeactivatingId(id)
    setTimeout(() => {
      setActiveEsims(activeEsims.map(esim =>
        esim.id === id
          ? { ...esim, status: esim.status === 'active' ? 'inactive' : 'active' }
          : esim
      ))
      setDeactivatingId(null)
    }, 500)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30'
      case 'inactive':
        return 'text-slate-400 bg-slate-400/10 border-slate-400/30'
      case 'expired':
        return 'text-red-400 bg-red-400/10 border-red-400/30'
      default:
        return 'text-slate-400'
    }
  }

  const getDataPercentage = (used: number, total: number) => (used / total) * 100

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">eSIM Management</h1>
        <p className="text-slate-400">Manage your global eSIM profiles and data plans</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-300">Active eSIMs</CardTitle>
              <span className="text-2xl">📱</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{activeEsims.filter(e => e.status === 'active').length}</p>
            <p className="text-xs text-slate-400 mt-2">Of {activeEsims.length} total</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-300">Total Data Used</CardTitle>
              <span className="text-2xl">📊</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{activeEsims.reduce((sum, e) => sum + e.dataUsed, 0).toFixed(1)} GB</p>
            <p className="text-xs text-slate-400 mt-2">Of {activeEsims.reduce((sum, e) => sum + e.dataTotal, 0)} GB total</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-300">Countries Covered</CardTitle>
              <span className="text-2xl">🌍</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{new Set(activeEsims.map(e => e.country)).size}</p>
            <p className="text-xs text-slate-400 mt-2">Unique locations</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-slate-800 border-slate-700 mb-8">
        <CardHeader>
          <CardTitle className="text-white">Your Active eSIMs</CardTitle>
          <CardDescription className="text-slate-400">Manage your active eSIM profiles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activeEsims.map((esim) => (
              <div
                key={esim.id}
                className={`p-4 rounded-lg bg-slate-700/50 border border-slate-600 transition-all ${
                  deactivatingId === esim.id ? 'opacity-50' : 'opacity-100'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-base sm:text-lg font-bold text-white">{esim.country}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(esim.status)}`}>
                        {esim.status.charAt(0).toUpperCase() + esim.status.slice(1)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400">
                      {esim.carrier} • {esim.phoneNumber}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">ICCID: {esim.iccid}</p>
                  </div>
                  <Button
                    onClick={() => toggleStatus(esim.id)}
                    variant="outline"
                    size="sm"
                    className={`border-slate-600 text-slate-300 hover:bg-slate-700 ${
                      esim.status === 'active' ? 'hover:text-red-300' : 'hover:text-green-300'
                    }`}
                  >
                    {esim.status === 'active' ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-600">
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Data Used</p>
                    <p className="text-base font-bold text-white">{esim.dataUsed} GB</p>
                    <div className="w-full bg-slate-600 rounded-full h-1 mt-2">
                      <div
                        className="bg-gradient-to-r from-orange-500 to-red-500 h-1 rounded-full"
                        style={{ width: `${getDataPercentage(esim.dataUsed, esim.dataTotal)}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Total Data</p>
                    <p className="text-base font-bold text-white">{esim.dataTotal} GB</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Validity</p>
                    <p className="text-base font-bold text-white">{esim.validity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Activated</p>
                    <p className="text-base font-bold text-white">{new Date(esim.activatedDate).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Available eSIM Plans</CardTitle>
          <CardDescription className="text-slate-400">Browse and purchase new eSIM plans</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {esimPlans.map((plan) => (
              <div key={plan.id} className="p-4 rounded-lg bg-slate-700/40 border border-slate-600 hover:border-blue-500/50 transition-all">
                <h4 className="text-base font-bold text-white mb-1">{plan.country}</h4>
                <p className="text-xs text-slate-400 mb-3">{plan.carrier}</p>
                
                <div className="space-y-2 mb-4 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Data:</span>
                    <span className="font-bold">{plan.dataAmount}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Validity:</span>
                    <span className="font-bold">{plan.validity}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Coverage:</span>
                    <span className="font-bold text-emerald-400">{plan.coverage.join(', ')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Price</p>
                    <p className="text-lg font-bold text-white">${plan.price}</p>
                  </div>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white text-sm">Purchase</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
