'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface SMSData {
  used: number
  total: number
}

interface SMSMessage {
  id: string
  recipient: string
  message: string
  sentDate: string
  status: 'sent' | 'pending' | 'failed'
}

export default function SMSPage() {
  const [smsData, setSmsData] = useState<SMSData | null>(null)
  const [messages, setMessages] = useState<SMSMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showSendForm, setShowSendForm] = useState(false)
  const [newMessage, setNewMessage] = useState({ recipient: '', message: '' })

  useEffect(() => {
    const fetchSMSData = async () => {
      try {
        // Mock SMS data - no API call needed
        setSmsData({
          used: 247,
          total: 1000
        })

        // Mock SMS messages
        setMessages([
          { id: '1', recipient: '+1-555-0101', message: 'Welcome to our service!', sentDate: 'Today 2:30 PM', status: 'sent' },
          { id: '2', recipient: '+1-555-0102', message: 'Your verification code is: 123456', sentDate: 'Today 1:15 PM', status: 'sent' },
          { id: '3', recipient: '+1-555-0103', message: 'Order confirmation #12345', sentDate: 'Yesterday 5:45 PM', status: 'sent' },
          { id: '4', recipient: '+1-555-0104', message: 'Reminder: Your appointment is tomorrow', sentDate: 'Yesterday 3:20 PM', status: 'sent' },
          { id: '5', recipient: '+1-555-0105', message: 'Special offer just for you!', sentDate: '2 days ago', status: 'failed' },
        ])
      } catch (error) {
        console.error('[v0] Failed to load SMS data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSMSData()
  }, [])

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (newMessage.recipient && newMessage.message) {
      const message: SMSMessage = {
        id: Date.now().toString(),
        recipient: newMessage.recipient,
        message: newMessage.message,
        sentDate: 'Just now',
        status: 'sent',
      }
      setMessages([message, ...messages])
      setNewMessage({ recipient: '', message: '' })
      setShowSendForm(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 md:p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin mx-auto mb-4"></div>
          <p className="text-sm sm:text-base text-slate-400">Loading SMS data...</p>
        </div>
      </div>
    )
  }

  const smsPercentage = smsData ? (smsData.used / smsData.total) * 100 : 0
  const remainingSMS = smsData ? smsData.total - smsData.used : 0

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Page Header */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">SMS Management</h1>
          <p className="text-xs sm:text-sm text-slate-400">Send and manage SMS messages</p>
        </div>
        <Button
          onClick={() => setShowSendForm(!showSendForm)}
          className="bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm w-full sm:w-auto flex-shrink-0"
        >
          {showSendForm ? 'Cancel' : '+ Send SMS'}
        </Button>
      </div>

      {/* SMS Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
        {/* Total SMS */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Total SMS</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold text-white break-words">{smsData?.total || 0}</p>
            <p className="text-xs text-slate-400 mt-1">Available this month</p>
          </CardContent>
        </Card>

        {/* Used SMS */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Used SMS</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold text-orange-400 break-words">{smsData?.used || 0}</p>
            <p className="text-xs text-slate-400 mt-1">{smsPercentage.toFixed(1)}% used</p>
          </CardContent>
        </Card>

        {/* Remaining SMS */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Remaining SMS</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold text-emerald-400 break-words">{remainingSMS}</p>
            <p className="text-xs text-slate-400 mt-1">Available to send</p>
          </CardContent>
        </Card>

        {/* SMS Cost */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">This Month Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold text-blue-400 break-words">${(smsData?.used || 0) * 0.05}</p>
            <p className="text-xs text-slate-400 mt-1">$0.05 per SMS</p>
          </CardContent>
        </Card>
      </div>

      {/* SMS Usage Progress */}
      <Card className="bg-slate-800 border-slate-700 mb-6 sm:mb-8">
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl text-white">SMS Usage</CardTitle>
          <CardDescription className="text-xs sm:text-sm text-slate-400">Current month progress</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-300">SMS Usage Progress</span>
                <span className="text-sm text-slate-400">{smsData?.used} / {smsData?.total}</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-4">
                <div
                  className="bg-gradient-to-r from-orange-500 to-red-500 h-4 rounded-full transition-all"
                  style={{ width: `${Math.min(smsPercentage, 100)}%` }}
                ></div>
              </div>
            </div>
            {smsPercentage > 80 && (
              <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                <p className="text-orange-400 text-sm">You've used {smsPercentage.toFixed(1)}% of your SMS quota. Consider upgrading your plan.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Send SMS Form */}
      {showSendForm && (
        <Card className="bg-slate-800 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white">Send SMS</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendMessage} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Recipient Number</label>
                <input
                  type="tel"
                  placeholder="+1-555-0000"
                  value={newMessage.recipient}
                  onChange={(e) => setNewMessage({ ...newMessage, recipient: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Message</label>
                <textarea
                  placeholder="Type your message here..."
                  value={newMessage.message}
                  onChange={(e) => setNewMessage({ ...newMessage, message: e.target.value })}
                  maxLength={160}
                  rows={4}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />
                <p className="text-xs text-slate-400 mt-2">{newMessage.message.length}/160 characters</p>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                Send SMS
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* SMS Messages History */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">SMS History</CardTitle>
          <CardDescription className="text-slate-400">Recently sent messages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {messages.length > 0 ? (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-4 rounded-lg bg-slate-700/50 border border-slate-600 hover:border-slate-500 transition-all"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="text-white font-medium">{msg.recipient}</p>
                      <p className="text-slate-300 text-sm mt-1">{msg.message}</p>
                    </div>
                    <button
                      className={`px-3 py-1 rounded-full text-xs font-medium ml-4 flex-shrink-0 ${
                        msg.status === 'sent'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : msg.status === 'pending'
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {msg.status === 'sent' ? 'Sent' : msg.status === 'pending' ? 'Pending' : 'Failed'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">{msg.sentDate}</p>
                </div>
              ))
            ) : (
              <p className="text-slate-400 text-center py-8">No SMS messages yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
