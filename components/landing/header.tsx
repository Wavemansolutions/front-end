'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function LandingHeader() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/landing" className="flex items-center gap-2 group flex-shrink-0">
          <div className="w-8 sm:w-10 h-8 sm:h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center group-hover:shadow-lg group-hover:shadow-blue-500/50 transition-all">
            <span className="text-white font-bold text-base sm:text-xl">T</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-white font-bold text-base sm:text-lg">TelecomHub</h1>
            <p className="text-slate-400 text-xs">Enterprise Solutions</p>
          </div>
        </Link>

        {/* Navigation Links - Desktop */}
        <div className="hidden md:flex items-center gap-6 lg:gap-8">
          <Link href="/landing" className="text-slate-300 hover:text-white transition-colors text-sm font-medium">
            Home
          </Link>
          <Link href="/landing/about" className="text-slate-300 hover:text-white transition-colors text-sm font-medium">
            About Us
          </Link>
          <Link href="/landing/pricing" className="text-slate-300 hover:text-white transition-colors text-sm font-medium">
            Pricing
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden p-2 rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Toggle menu"
        >
          <svg
            className="w-6 h-6 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={isOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
            />
          </svg>
        </button>

        {/* Login Button - Desktop */}
        <Button asChild className="hidden sm:inline-flex bg-blue-600 hover:bg-blue-700 text-white text-sm">
          <Link href="/auth/login">Login</Link>
        </Button>
      </nav>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-slate-800/95 backdrop-blur-md border-t border-slate-700">
          <div className="px-4 py-4 space-y-3">
            <Link
              href="/landing"
              className="block text-slate-300 hover:text-white transition-colors text-sm font-medium py-2"
              onClick={() => setIsOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/landing/about"
              className="block text-slate-300 hover:text-white transition-colors text-sm font-medium py-2"
              onClick={() => setIsOpen(false)}
            >
              About Us
            </Link>
            <Link
              href="/landing/pricing"
              className="block text-slate-300 hover:text-white transition-colors text-sm font-medium py-2"
              onClick={() => setIsOpen(false)}
            >
              Pricing
            </Link>
            <Button asChild className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm">
              <Link href="/auth/login">Login</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
