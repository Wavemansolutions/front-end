'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface VoipAccount {
  id: string
  sipUsername: string
  phoneNumber: string
  status: 'active' | 'inactive' | 'suspended'
  monthly: number
  minutesUsed: number
  totalMinutes: number
  createdDate: string
}

interface CallLog {
  id: string
  direction: 'inbound' | 'outbound'
  phoneNumber: string
  duration: number
  date: string
  cost: number
  status: 'completed' | 'missed' | 'failed'
}

export default function VoipPage() {
  const [accounts, setAccounts] = useState<VoipAccount[]>([
    {
      id: '1',
      sipUsername: 'user.john',
      phoneNumber: '+1 (555) 123-4567',
      status: 'active',
      monthly: 29.99,
      minutesUsed: 1240,
      totalMinutes: 3000,
      createdDate: '2023-08-15',
    },
    {
      id: '2',
      sipUsername: 'user.jane',
      phoneNumber: '+1 (555) 987-6543',
      status: 'active',
      monthly: 49.99,
      minutesUsed: 2850,
      totalMinutes: 5000,
      createdDate: '2023-09-20',
    },
  ])

  const [callLogs] = useState<CallLog[]>([
    { id: '1', direction: 'outbound', phoneNumber: '+1 (555) 111-1111', duration: 1245, date: '2024-02-15 14:30', cost: 0.85, status: 'completed' },
    { id: '2', direction: 'inbound', phoneNumber: '+1 (555) 222-2222', duration: 320, date: '2024-02-15 13:45', cost: 0, status: 'completed' },
    { id: '3', direction: 'outbound', phoneNumber: '+1 (555) 333-3333', duration: 0, date: '2024-02-15 10:20', cost: 0, status: 'missed' },
    { id: '4', direction: 'outbound', phoneNumber: '+1 (555) 444-4444', duration: 2100, date: '2024-02-14 15:15', cost: 1.45, status: 'completed' },
    { id: '5', direction: 'inbound', phoneNumber: '+1 (555) 555-5555', duration: 550, date: '2024-02-14 11:00', cost: 0, status: 'completed' },
  ])

  const [newAccount, setNewAccount] = useState({ sipUsername: '', name: '' })
  const [showAddForm, setShowAddForm] = useState(false)

  const handleAddAccount = () => {
    if (!newAccount.sipUsername || !newAccount.name) {
      alert('Please fill in all fields')
      return
    }

    const newVoipAccount: VoipAccount = {
      id: Date.now().toString(),
      sipUsername: newAccount.sipUsername,
      phoneNumber: '+1 (555) ' + Math.random().toString().slice(2, 5) + '-' + Math.random().toString().slice(2, 6),
      status: 'active',
      monthly: 29.99,
      minutesUsed: 0,
      totalMinutes: 3000,
      createdDate: new Date().toISOString().split('T')[0],
    }

    setAccounts([...accounts, newVoipAccount])
    setNewAccount({ sipUsername: '', name: '' })
    setShowAddForm(false)
  }

  const toggleAccountStatus = (id: string) => {
    setAccounts(accounts.map(acc =>
      acc.id === id
        ? { ...acc, status: acc.status === 'active' ? 'inactive' : 'active' }
        : acc
    ))
  }

  const totalMinutes = accounts.reduce((sum, acc) => sum + acc.minutesUsed, 0)
  const totalCost = accounts.reduce((sum, acc) => sum + acc.monthly, 0)
  const activeAccounts = accounts.filter(acc => acc.status === 'active').length

  return (
    <div className="p-8 space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">VoIP Services</h1>
          <p className="text-slate-400">Manage your VoIP accounts and call settings</p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
        >
          Add VoIP Account
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Active Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{activeAccounts}</div>
            <p className="text-xs text-slate-400 mt-1">Of {accounts.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Minutes Used</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{totalMinutes.toLocaleString()}</div>
            <p className="text-xs text-slate-400 mt-1">This month</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Monthly Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">${totalCost.toFixed(2)}</div>
            <p className="text-xs text-slate-400 mt-1">Total recurring</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Call Quality</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">98%</div>
            <p className="text-xs text-slate-400 mt-1">Average MOS</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Account Form */}
      {showAddForm && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Create New VoIP Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Account Name</label>
                <Input
                  type="text"
                  placeholder="e.g., Office Main Line"
                  value={newAccount.name}
                  onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">SIP Username</label>
                <Input
                  type="text"
                  placeholder="e.g., user.office"
                  value={newAccount.sipUsername}
                  onChange={(e) => setNewAccount({ ...newAccount, sipUsername: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setShowAddForm(false)} className="border-slate-600 text-slate-300">
                Cancel
              </Button>
              <Button onClick={handleAddAccount} className="bg-green-600 hover:bg-green-700">
                Create Account
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* VoIP Accounts */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-white">VoIP Accounts</h2>
          <div className="space-y-4">
            {accounts.map((account) => {
              const usagePercent = (account.minutesUsed / account.totalMinutes) * 100
              return (
                <Card key={account.id} className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-bold">{account.sipUsername}</p>
                          <p className="text-sm text-slate-400">{account.phoneNumber}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              account.status === 'active'
                                ? 'bg-green-600/20 text-green-400 border border-green-600/50'
                                : 'bg-red-600/20 text-red-400 border border-red-600/50'
                            }`}
                          >
                            {account.status.charAt(0).toUpperCase() + account.status.slice(1)}
                          </span>
                          <Button
                            onClick={() => toggleAccountStatus(account.id)}
                            size="sm"
                            variant="outline"
                            className="border-slate-600 text-slate-300 hover:bg-slate-700"
                          >
                            {account.status === 'active' ? 'Disable' : 'Enable'}
                          </Button>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-slate-700/50 p-3 rounded-lg">
                          <p className="text-xs text-slate-400">Monthly Cost</p>
                          <p className="text-white font-bold">${account.monthly}</p>
                        </div>
                        <div className="bg-slate-700/50 p-3 rounded-lg">
                          <p className="text-xs text-slate-400">Minutes Used</p>
                          <p className="text-white font-bold">{account.minutesUsed.toLocaleString()}</p>
                        </div>
                        <div className="bg-slate-700/50 p-3 rounded-lg">
                          <p className="text-xs text-slate-400">Created</p>
                          <p className="text-white font-bold text-xs">{account.createdDate}</p>
                        </div>
                      </div>

                      {/* Usage Bar */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm text-slate-400">Minutes Usage</p>
                          <p className="text-sm text-white font-semibold">{account.minutesUsed}/{account.totalMinutes}</p>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(usagePercent, 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <Button size="sm" variant="outline" className="flex-1 border-slate-600 text-slate-300">
                          View Calls
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1 border-slate-600 text-slate-300">
                          Settings
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1 border-red-600/50 text-red-400 hover:bg-red-600/10">
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Call Logs & Info */}
        <div className="space-y-4">
          {/* Feature Overview */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">VoIP Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Call Recording
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Call Forwarding
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Voicemail to Email
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  IVR Setup
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Conference Bridge
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Recent Calls */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-sm">Recent Calls</CardTitle>
              <CardDescription className="text-slate-400 text-xs">Last 5 calls</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {callLogs.slice(0, 5).map((call) => (
                  <div key={call.id} className="p-2 bg-slate-700/50 rounded-lg text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-white">{call.direction === 'inbound' ? 'From' : 'To'} {call.phoneNumber}</span>
                      <span className={`font-semibold ${
                        call.status === 'completed' ? 'text-green-400' : call.status === 'missed' ? 'text-red-400' : 'text-slate-400'
                      }`}>
                        {call.duration > 0 ? `${(call.duration / 60).toFixed(1)}m` : 'Missed'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>{call.date}</span>
                      {call.cost > 0 && <span className="text-blue-400">${call.cost.toFixed(2)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
