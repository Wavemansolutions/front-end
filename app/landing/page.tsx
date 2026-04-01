import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { LandingHeader } from '@/components/landing/header'

export default function LandingHome() {
  const services = [
    { icon: '💰', title: 'Wallet Management', description: 'Manage your account balance with ease', color: 'from-blue-600 to-blue-700' },
    { icon: '☎️', title: 'Extensions', description: 'Configure and manage phone extensions', color: 'from-cyan-600 to-cyan-700' },
    { icon: '📱', title: 'SMS Services', description: 'Send and receive SMS messages', color: 'from-purple-600 to-purple-700' },
    { icon: '💳', title: 'Topup Services', description: 'Airtime, data, cable, electricity topup', color: 'from-green-600 to-green-700' },
    { icon: '📞', title: 'VoIP', description: 'Crystal clear voice over IP calls', color: 'from-orange-600 to-orange-700' },
    { icon: '📲', title: 'Virtual Numbers', description: 'Global virtual phone numbers', color: 'from-pink-600 to-pink-700' },
    { icon: '🎁', title: 'Giftcards', description: 'Digital gift cards from top brands', color: 'from-indigo-600 to-indigo-700' },
    { icon: '✈️', title: 'Flight Booking', description: 'Book flights worldwide instantly', color: 'from-red-600 to-red-700' },
    { icon: '🏠', title: 'Airbnb Stays', description: 'Book accommodations globally', color: 'from-teal-600 to-teal-700' },
  ]

  return (
    <div className="bg-slate-900 min-h-screen">
      <LandingHeader />

      {/* Hero Section */}
      <section className="pt-20 sm:pt-28 md:pt-32 pb-12 sm:pb-16 md:pb-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center space-y-4 sm:space-y-6">
          <h2 className="text-3xl sm:text-5xl md:text-7xl font-bold text-white leading-tight">
            The Complete Enterprise{' '}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Telecom & Travel
            </span>{' '}
            Platform
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto px-2 sm:px-0">
            All your communication, travel, and lifestyle needs in one powerful platform. Manage extensions, send SMS, book flights, and more.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center pt-2 sm:pt-4">
            <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full text-sm sm:text-base">
              <Link href="/register">Get Started Free</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-slate-600 text-slate-200 hover:bg-slate-800 rounded-full text-sm sm:text-base">
              <Link href="#services">Explore Services</Link>
            </Button>
          </div>
        </div>

        {/* Hero Stats */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 md:gap-8 mt-10 sm:mt-14 md:mt-16">
          <div className="text-center">
            <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">10K+</p>
            <p className="text-xs sm:text-sm md:text-base text-slate-400">Active Users</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">99.9%</p>
            <p className="text-xs sm:text-sm md:text-base text-slate-400">Uptime SLA</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">24/7</p>
            <p className="text-xs sm:text-sm md:text-base text-slate-400">Support</p>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section id="services" className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 bg-slate-800/50 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <h3 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white text-center mb-3 sm:mb-4">
            Complete Service Suite
          </h3>
          <p className="text-slate-400 text-center mb-8 sm:mb-12 md:mb-16 max-w-2xl mx-auto text-sm sm:text-base px-2 sm:px-0">
            Everything you need for enterprise communications and travel management in one integrated platform
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
            {services.map((service, idx) => (
              <div
                key={idx}
                className="group relative overflow-hidden rounded-xl sm:rounded-2xl bg-slate-700/40 border border-slate-700 hover:border-slate-600 transition-all duration-300 p-5 sm:p-6 md:p-8"
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className={`absolute inset-0 bg-gradient-to-br ${service.color} opacity-10`}></div>
                </div>
                <div className="relative z-10">
                  <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">{service.icon}</div>
                  <h4 className="text-base sm:text-lg md:text-xl font-bold text-white mb-1 sm:mb-2">{service.title}</h4>
                  <p className="text-slate-300 text-xs sm:text-sm">{service.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <h3 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white text-center mb-8 sm:mb-12 md:mb-16">
            Why Choose Minimal Topup Technologies?
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 md:gap-12">
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 text-2xl">⚡</div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Lightning Fast</h4>
                  <p className="text-slate-400">Instant processing of all requests with real-time notifications</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 text-2xl">🔒</div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Enterprise Security</h4>
                  <p className="text-slate-400">Bank-level encryption and compliance with international standards</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 text-2xl">📊</div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Advanced Analytics</h4>
                  <p className="text-slate-400">Detailed reports and insights into your usage patterns</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 text-2xl">🌍</div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Global Coverage</h4>
                  <p className="text-slate-400">Services available in 150+ countries worldwide</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 text-2xl">💰</div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Competitive Pricing</h4>
                  <p className="text-slate-400">Transparent pricing with no hidden fees or surprises</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 text-2xl">👥</div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Expert Support</h4>
                  <p className="text-slate-400">Dedicated support team available round the clock</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 md:px-8 bg-gradient-to-r from-blue-900/30 to-cyan-900/30 border-y border-slate-700">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h3 className="text-4xl md:text-5xl font-bold text-white">
            Ready to Transform Your Communications?
          </h3>
          <p className="text-xl text-slate-300">
            Join thousands of businesses already using Minimal Topup Technologies for their enterprise communication needs
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full">
              <Link href="/register">Start Free Trial</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-slate-600 text-slate-200 hover:bg-slate-800 rounded-full">
              <Link href="/landing/pricing">View Pricing</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 sm:py-12 px-4 sm:px-6 md:px-8 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8 mb-6 sm:mb-8">
            <div>
              <h5 className="text-white font-bold mb-3 text-sm sm:text-base">Product</h5>
              <ul className="space-y-2 text-slate-400 text-xs sm:text-sm">
                <li><Link href="#" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Security</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="text-white font-bold mb-3 text-sm sm:text-base">Company</h5>
              <ul className="space-y-2 text-slate-400 text-xs sm:text-sm">
                <li><Link href="#" className="hover:text-white transition-colors">About</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Careers</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="text-white font-bold mb-3 text-sm sm:text-base">Resources</h5>
              <ul className="space-y-2 text-slate-400 text-xs sm:text-sm">
                <li><Link href="#" className="hover:text-white transition-colors">Docs</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Support</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Status</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="text-white font-bold mb-3 text-sm sm:text-base">Legal</h5>
              <ul className="space-y-2 text-slate-400 text-xs sm:text-sm">
                <li><Link href="#" className="hover:text-white transition-colors">Privacy</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Terms</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Cookies</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-6 sm:pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-slate-400 text-xs sm:text-sm text-center sm:text-left">© 2026 Minimal Topup Technologies. All rights reserved.</p>
            <div className="flex gap-4 sm:gap-6">
              <Link href="#" className="text-slate-400 hover:text-white transition-colors text-xs sm:text-sm">Twitter</Link>
              <Link href="#" className="text-slate-400 hover:text-white transition-colors text-xs sm:text-sm">LinkedIn</Link>
              <Link href="#" className="text-slate-400 hover:text-white transition-colors text-xs sm:text-sm">GitHub</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
