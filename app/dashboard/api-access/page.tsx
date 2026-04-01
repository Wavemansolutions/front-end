'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface APIKey {
  id: string
  name: string
  key: string
  maskedKey: string
  createdDate: string
  lastUsed: string
  status: 'active' | 'revoked'
}

export default function APIAccessPage() {
  const [apiKeys, setApiKeys] = useState<APIKey[]>([
    {
      id: '1',
      name: 'Production API Key',
      key: 'sk_live_7z9m2k4l9p1q5r3s8t2u',
      maskedKey: 'sk_live_****...t2u',
      createdDate: 'Jan 15, 2026',
      lastUsed: '1 hour ago',
      status: 'active',
    },
    {
      id: '2',
      name: 'Staging Environment',
      key: 'sk_test_4x6n9p2w3e5r7u1i9o4',
      maskedKey: 'sk_test_****...o4',
      createdDate: 'Jan 10, 2026',
      lastUsed: '2 days ago',
      status: 'active',
    },
  ])
  const [showNewKeyForm, setShowNewKeyForm] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault()
    if (newKeyName) {
      const newKey: APIKey = {
        id: Date.now().toString(),
        name: newKeyName,
        key: `sk_${Math.random().toString(36).substring(2, 15)}`,
        maskedKey: `sk_****...${Math.random().toString(36).substring(2, 5)}`,
        createdDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
        lastUsed: 'Never',
        status: 'active',
      }
      setApiKeys([...apiKeys, newKey])
      setNewKeyName('')
      setShowNewKeyForm(false)
    }
  }

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const handleRevokeKey = (id: string) => {
    setApiKeys(apiKeys.map((k) => (k.id === id ? { ...k, status: 'revoked' } : k)))
  }

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">API Access</h1>
          <p className="text-slate-400">Manage your API keys and integration settings</p>
        </div>
        <Button
          onClick={() => setShowNewKeyForm(!showNewKeyForm)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {showNewKeyForm ? 'Cancel' : '+ Generate New Key'}
        </Button>
      </div>

      {/* API Documentation Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="bg-slate-800 border-slate-700 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-white">API Documentation</CardTitle>
            <CardDescription className="text-slate-400">Get started with our REST API</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-slate-700/50 rounded-lg border border-slate-600">
              <p className="text-slate-300 font-medium mb-2">API Endpoint</p>
              <p className="text-cyan-400 font-mono text-sm break-all">https://api.telecomhub.io/v1</p>
            </div>
            <div>
              <p className="text-slate-300 font-medium mb-3">Quick Links</p>
              <div className="space-y-2">
                <a href="#" className="block text-blue-400 hover:text-blue-300 text-sm">
                  → Full API Documentation
                </a>
                <a href="#" className="block text-blue-400 hover:text-blue-300 text-sm">
                  → Code Examples & SDKs
                </a>
                <a href="#" className="block text-blue-400 hover:text-blue-300 text-sm">
                  → Webhook Reference
                </a>
                <a href="#" className="block text-blue-400 hover:text-blue-300 text-sm">
                  → Status Page
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-900/20 to-blue-800/10 border-blue-700/30">
          <CardHeader>
            <CardTitle className="text-white text-base">API Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-slate-300 text-sm mb-1">Service Health</p>
              <p className="text-emerald-400 font-bold">Operational</p>
            </div>
            <div>
              <p className="text-slate-300 text-sm mb-1">Uptime</p>
              <p className="text-white font-bold">99.99%</p>
            </div>
            <div>
              <p className="text-slate-300 text-sm mb-1">Response Time</p>
              <p className="text-white font-bold">45ms avg</p>
            </div>
            <Button size="sm" variant="outline" className="w-full border-blue-600 text-blue-400 hover:bg-blue-600/20 text-xs">
              View Status Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Create New API Key Form */}
      {showNewKeyForm && (
        <Card className="bg-slate-800 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white">Generate New API Key</CardTitle>
            <CardDescription className="text-slate-400">Create a new API key for authentication</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateKey} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Key Name</label>
                <input
                  type="text"
                  placeholder="e.g., Production Mobile App"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-slate-400 mt-1">Give this key a descriptive name for easy identification</p>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                Generate API Key
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* API Keys List */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Your API Keys</CardTitle>
          <CardDescription className="text-slate-400">Manage your API keys for authentication and integration</CardDescription>
        </CardHeader>
        <CardContent>
          {apiKeys.length > 0 ? (
            <div className="space-y-4">
              {apiKeys.map((apiKey) => (
                <div
                  key={apiKey.id}
                  className={`p-6 rounded-lg border transition-all ${
                    apiKey.status === 'active'
                      ? 'bg-slate-700/50 border-slate-600 hover:border-slate-500'
                      : 'bg-slate-700/30 border-red-600/30 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-white font-bold text-lg">{apiKey.name}</p>
                      <p className="text-slate-400 text-sm">Created {apiKey.createdDate}</p>
                    </div>
                    <button
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        apiKey.status === 'active'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {apiKey.status === 'active' ? 'Active' : 'Revoked'}
                    </button>
                  </div>

                  {/* API Key Display */}
                  <div className="mb-4 p-4 bg-slate-800 rounded-lg border border-slate-700">
                    <p className="text-slate-400 text-xs mb-2">API Key</p>
                    <div className="flex items-center justify-between">
                      <p className="text-cyan-400 font-mono text-sm break-all">{apiKey.maskedKey}</p>
                      {apiKey.status === 'active' && (
                        <button
                          onClick={() => handleCopyKey(apiKey.key)}
                          className="ml-4 px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-xs font-medium transition-colors flex-shrink-0"
                        >
                          {copiedKey === apiKey.key ? 'Copied!' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Key Details */}
                  <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                      <p className="text-slate-400 mb-1">Last Used</p>
                      <p className="text-slate-300">{apiKey.lastUsed}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Permissions</p>
                      <p className="text-slate-300">Full Access</p>
                    </div>
                  </div>

                  {/* Actions */}
                  {apiKey.status === 'active' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-600">
                        View Activity
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRevokeKey(apiKey.id)}
                        className="flex-1 border-red-600 text-red-400 hover:bg-red-600/20"
                      >
                        Revoke
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-400 mb-4">No API keys yet</p>
              <Button onClick={() => setShowNewKeyForm(true)} className="bg-blue-600 hover:bg-blue-700">
                Generate Your First API Key
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Code Examples */}
      <Card className="bg-slate-800 border-slate-700 mt-8">
        <CardHeader>
          <CardTitle className="text-white">Example Usage</CardTitle>
          <CardDescription className="text-slate-400">Get started with code examples in your preferred language</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <p className="text-slate-300 font-medium mb-3">cURL Example</p>
              <div className="p-4 bg-slate-900 rounded-lg overflow-x-auto">
                <code className="text-cyan-400 text-sm font-mono whitespace-pre-wrap">
{`curl -X POST https://api.telecomhub.io/v1/sms/send \\
  -H "Authorization: Bearer sk_live_xxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+1-555-0000",
    "message": "Hello from Minimal Topup Technologies!"
  }'`}
                </code>
              </div>
            </div>

            <div>
              <p className="text-slate-300 font-medium mb-3">JavaScript Example</p>
              <div className="p-4 bg-slate-900 rounded-lg overflow-x-auto">
                <code className="text-cyan-400 text-sm font-mono whitespace-pre-wrap">
{`const axios = require('axios');

axios.post('https://api.telecomhub.io/v1/sms/send', {
  to: '+1-555-0000',
  message: 'Hello from Minimal Topup Technologies!'
}, {
  headers: {
    'Authorization': 'Bearer sk_live_xxxxx'
  }
});`}
                </code>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* API Limits */}
      <Card className="bg-slate-800 border-slate-700 mt-8">
        <CardHeader>
          <CardTitle className="text-white">Rate Limits</CardTitle>
          <CardDescription className="text-slate-400">Your current API usage and limits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-slate-400 text-sm mb-2">Requests This Hour</p>
              <p className="text-3xl font-bold text-white">2,450</p>
              <p className="text-xs text-slate-400 mt-1">Of 10,000 limit</p>
              <div className="w-full bg-slate-700 rounded-full h-2 mt-3">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '24.5%' }}></div>
              </div>
            </div>
            <div>
              <p className="text-slate-400 text-sm mb-2">Requests This Day</p>
              <p className="text-3xl font-bold text-white">18,500</p>
              <p className="text-xs text-slate-400 mt-1">Of 100,000 limit</p>
              <div className="w-full bg-slate-700 rounded-full h-2 mt-3">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '18.5%' }}></div>
              </div>
            </div>
            <div>
              <p className="text-slate-400 text-sm mb-2">Requests This Month</p>
              <p className="text-3xl font-bold text-white">450,000</p>
              <p className="text-xs text-slate-400 mt-1">Of 2,000,000 limit</p>
              <div className="w-full bg-slate-700 rounded-full h-2 mt-3">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '22.5%' }}></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
