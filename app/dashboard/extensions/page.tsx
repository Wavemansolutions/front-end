'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Extension {
  id: string
  number: string
  name: string
  status: 'active' | 'inactive'
  lastActive: string
}

export default function ExtensionsPage() {
  const [extensions, setExtensions] = useState<Extension[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newExtension, setNewExtension] = useState({ number: '', name: '' })

  useEffect(() => {
    const fetchExtensions = async () => {
      try {
        const response = await fetch('/api/dashboard/extensions')
        const data = await response.json()
        setExtensions(data.extensions)
      } catch (error) {
        console.error('Failed to fetch extensions:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchExtensions()
  }, [])

  const handleAddExtension = (e: React.FormEvent) => {
    e.preventDefault()
    if (newExtension.number && newExtension.name) {
      const extension = {
        id: Date.now().toString(),
        number: newExtension.number,
        name: newExtension.name,
        status: 'active' as const,
        lastActive: 'now',
      }
      setExtensions([...extensions, extension])
      setNewExtension({ number: '', name: '' })
      setShowAddForm(false)
    }
  }

  const toggleExtensionStatus = (id: string) => {
    setExtensions(
      extensions.map((ext) =>
        ext.id === id ? { ...ext, status: ext.status === 'active' ? 'inactive' : 'active' } : ext
      )
    )
  }

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading extensions...</p>
        </div>
      </div>
    )
  }

  const activeCount = extensions.filter((e) => e.status === 'active').length

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Extensions</h1>
          <p className="text-slate-400">Manage your phone extensions and team members</p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {showAddForm ? 'Cancel' : '+ Add Extension'}
        </Button>
      </div>

      {/* Add Extension Form */}
      {showAddForm && (
        <Card className="bg-slate-800 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white">Create New Extension</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddExtension} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Extension Number</label>
                  <input
                    type="text"
                    placeholder="e.g., 101"
                    value={newExtension.number}
                    onChange={(e) => setNewExtension({ ...newExtension, number: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Extension Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Sales Team"
                    value={newExtension.name}
                    onChange={(e) => setNewExtension({ ...newExtension, name: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                Create Extension
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Total Extensions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{extensions.length}</p>
            <p className="text-xs text-slate-400 mt-1">Of 10 available</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Active Extensions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-400">{activeCount}</p>
            <p className="text-xs text-slate-400 mt-1">{Math.round((activeCount / extensions.length) * 100)}% utilization</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Inactive Extensions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-orange-400">{extensions.length - activeCount}</p>
            <p className="text-xs text-slate-400 mt-1">Not in use</p>
          </CardContent>
        </Card>
      </div>

      {/* Extensions List */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">All Extensions</CardTitle>
          <CardDescription className="text-slate-400">View and manage all your extensions</CardDescription>
        </CardHeader>
        <CardContent>
          {extensions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {extensions.map((extension) => (
                <div
                  key={extension.id}
                  className="p-6 rounded-lg border border-slate-600 hover:border-slate-500 transition-all bg-slate-700/50"
                >
                  {/* Extension Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-slate-300 text-sm">Extension</p>
                      <p className="text-white text-2xl font-bold mt-1">{extension.number}</p>
                    </div>
                    <button
                      onClick={() => toggleExtensionStatus(extension.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        extension.status === 'active'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-600 text-slate-300'
                      }`}
                    >
                      {extension.status === 'active' ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  {/* Extension Details */}
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-slate-400 mb-1">Name</p>
                      <p className="text-white font-medium">{extension.name}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Last Active</p>
                      <p className="text-white">{extension.lastActive}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <Button size="sm" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-600">
                      Configure
                    </Button>
                    <Button size="sm" variant="outline" className="border-red-600 text-red-400 hover:bg-red-600/20">
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-400 mb-4">No extensions yet</p>
              <Button onClick={() => setShowAddForm(true)} className="bg-blue-600 hover:bg-blue-700">
                Create Your First Extension
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
