'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('account')
  const [formData, setFormData] = useState({
    fullName: 'John Doe',
    email: 'admin@telecom.com',
    company: 'Tech Company Inc',
    phone: '+1-555-0100',
  })
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    smsAlerts: false,
    weeklyReport: true,
    promotions: false,
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleFormChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value })
  }

  const handleNotificationChange = (field: string) => {
    setNotifications({ ...notifications, [field]: !notifications[field as keyof typeof notifications] })
  }

  const handleSaveProfile = async () => {
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      alert('Profile updated successfully!')
    }, 1000)
  }

  const tabs = [
    { id: 'account', label: 'Account Settings', icon: '👤' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'billing', label: 'Billing & Plans', icon: '💳' },
  ]

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Settings</h1>
        <p className="text-slate-400">Manage your account preferences and security</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-slate-700 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 border-b-2 font-medium text-sm whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Account Settings Tab */}
      {activeTab === 'account' && (
        <div className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Profile Information</CardTitle>
              <CardDescription className="text-slate-400">Update your personal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Full Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleFormChange('fullName', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Company</label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => handleFormChange('company', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleFormChange('phone', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <Button
                onClick={handleSaveProfile}
                disabled={isSaving}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Account Type</CardTitle>
              <CardDescription className="text-slate-400">Your current plan and status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-sm mb-1">Plan Type</p>
                  <p className="text-white font-bold text-lg">Enterprise</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm mb-1">Status</p>
                  <p className="text-emerald-400 font-bold text-lg">Active</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm mb-1">Member Since</p>
                  <p className="text-white font-bold text-lg">Jan 2024</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm mb-1">Next Renewal</p>
                  <p className="text-white font-bold text-lg">Feb 28, 2026</p>
                </div>
              </div>
              <Button variant="outline" className="w-full border-slate-600 text-slate-300 hover:bg-slate-700">
                Upgrade Plan
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Password</CardTitle>
              <CardDescription className="text-slate-400">Change your password regularly to keep your account secure</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Current Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">New Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Confirm Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <Button className="w-full bg-blue-600 hover:bg-blue-700">Update Password</Button>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Two-Factor Authentication</CardTitle>
              <CardDescription className="text-slate-400">Add an extra layer of security to your account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-slate-700/50 rounded-lg mb-4">
                <p className="text-slate-300 text-sm">Two-factor authentication is currently <span className="text-orange-400 font-bold">disabled</span></p>
              </div>
              <Button className="w-full bg-emerald-600 hover:bg-emerald-700">Enable 2FA</Button>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Active Sessions</CardTitle>
              <CardDescription className="text-slate-400">Manage your active sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="p-4 bg-slate-700/50 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">Chrome on macOS</p>
                    <p className="text-slate-400 text-sm">Last active: Just now</p>
                  </div>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-xs rounded-full font-medium">Current</span>
                </div>
                <div className="p-4 bg-slate-700/50 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">Safari on iPhone</p>
                    <p className="text-slate-400 text-sm">Last active: 2 hours ago</p>
                  </div>
                  <Button size="sm" variant="outline" className="border-red-600 text-red-400 hover:bg-red-600/20">
                    Sign Out
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Email Notifications</CardTitle>
              <CardDescription className="text-slate-400">Choose what emails you want to receive</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries({
                emailAlerts: 'Security Alerts',
                weeklyReport: 'Weekly Reports',
              }).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                  <label className="text-slate-300 font-medium cursor-pointer">{label}</label>
                  <button
                    onClick={() => handleNotificationChange(key)}
                    className={`w-12 h-6 rounded-full transition-all ${
                      notifications[key as keyof typeof notifications]
                        ? 'bg-emerald-600'
                        : 'bg-slate-600'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-all ${
                        notifications[key as keyof typeof notifications]
                          ? 'translate-x-6'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">SMS Notifications</CardTitle>
              <CardDescription className="text-slate-400">Receive critical alerts via SMS</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries({
                smsAlerts: 'Critical System Alerts',
              }).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                  <label className="text-slate-300 font-medium cursor-pointer">{label}</label>
                  <button
                    onClick={() => handleNotificationChange(key)}
                    className={`w-12 h-6 rounded-full transition-all ${
                      notifications[key as keyof typeof notifications]
                        ? 'bg-emerald-600'
                        : 'bg-slate-600'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-all ${
                        notifications[key as keyof typeof notifications]
                          ? 'translate-x-6'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Marketing Preferences</CardTitle>
              <CardDescription className="text-slate-400">Manage promotional communications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries({
                promotions: 'Promotional Offers',
              }).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                  <label className="text-slate-300 font-medium cursor-pointer">{label}</label>
                  <button
                    onClick={() => handleNotificationChange(key)}
                    className={`w-12 h-6 rounded-full transition-all ${
                      notifications[key as keyof typeof notifications]
                        ? 'bg-emerald-600'
                        : 'bg-slate-600'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-all ${
                        notifications[key as keyof typeof notifications]
                          ? 'translate-x-6'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Billing Tab */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Current Plan</CardTitle>
              <CardDescription className="text-slate-400">Your enterprise subscription details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-6 bg-gradient-to-r from-blue-900/20 to-cyan-900/20 border border-blue-700/30 rounded-lg">
                  <p className="text-slate-400 text-sm mb-1">Plan Name</p>
                  <h3 className="text-white font-bold text-2xl mb-4">Enterprise Plan</h3>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-slate-400 mb-1">Price</p>
                      <p className="text-white font-bold text-lg">$499/mo</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Extensions</p>
                      <p className="text-white font-bold text-lg">10</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">SMS/Month</p>
                      <p className="text-white font-bold text-lg">10,000</p>
                    </div>
                  </div>
                </div>
                <Button variant="outline" className="w-full border-slate-600 text-slate-300 hover:bg-slate-700">
                  View All Plans
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Billing History</CardTitle>
              <CardDescription className="text-slate-400">Your recent invoices and payments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { date: 'Feb 1, 2026', amount: '$499.00', status: 'Paid' },
                  { date: 'Jan 1, 2026', amount: '$499.00', status: 'Paid' },
                  { date: 'Dec 1, 2025', amount: '$499.00', status: 'Paid' },
                ].map((invoice, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                    <div>
                      <p className="text-white font-medium">{invoice.date}</p>
                      <p className="text-slate-400 text-sm">{invoice.amount}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-xs rounded-full font-medium">
                        {invoice.status}
                      </span>
                      <Button size="sm" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-red-900/10 border-red-700/30">
            <CardHeader>
              <CardTitle className="text-red-400">Danger Zone</CardTitle>
              <CardDescription className="text-red-300/70">Irreversible actions</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full border-red-600 text-red-400 hover:bg-red-600/20">
                Cancel Subscription
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
