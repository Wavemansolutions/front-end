import { LandingHeader } from '@/components/landing/header'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function AboutPage() {
  return (
    <div className="bg-slate-900 min-h-screen">
      <LandingHeader />

      {/* About Hero */}
      <section className="pt-20 sm:pt-28 md:pt-32 pb-12 sm:pb-16 md:pb-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center space-y-4 sm:space-y-6">
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-bold text-white leading-tight">
            About <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Minimal Topup Technologies</span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-3xl mx-auto px-2 sm:px-0">
            Founded with a mission to revolutionize how businesses manage their communications and travel needs
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 bg-slate-800/50 w-full">
        <div className="max-w-4xl mx-auto w-full space-y-8 sm:space-y-10 md:space-y-12">
          <div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 sm:mb-6">Our Mission</h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed mb-3 sm:mb-4">
              At Minimal Topup Technologies, we believe that enterprise communications shouldn't be complicated. Our mission is to provide a unified platform that simplifies how businesses manage phone extensions, messaging, travel bookings, and lifestyle services.
            </p>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              We're committed to delivering world-class service, innovative solutions, and unwavering support to every customer.
            </p>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 sm:mb-6">Our Vision</h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed mb-3 sm:mb-4">
              To become the world's most trusted platform for enterprise communications and travel services, enabling businesses of all sizes to communicate globally, manage resources efficiently, and focus on what matters most.
            </p>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 sm:mb-6">Our Values</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {[
                { title: 'Innovation', desc: 'Constantly pushing boundaries and embracing new technologies' },
                { title: 'Reliability', desc: '99.9% uptime SLA and always available when you need us' },
                { title: 'Security', desc: 'Bank-level encryption and compliance with global standards' },
                { title: 'Customer Focus', desc: '24/7 support team dedicated to your success' },
              ].map((value, idx) => (
                <div key={idx} className="p-4 sm:p-6 rounded-lg bg-slate-700/40 border border-slate-700">
                  <h3 className="text-base sm:text-lg md:text-xl font-bold text-white mb-2">{value.title}</h3>
                  <p className="text-slate-400 text-xs sm:text-sm md:text-base">{value.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <h2 className="text-2xl sm:text-4xl font-bold text-white text-center mb-8 sm:mb-12 md:mb-16">
            Meet Our Team
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              { name: 'John Smith', role: 'CEO & Founder', bio: 'Former VP at TeleCorp with 15+ years in telecom' },
              { name: 'Sarah Johnson', role: 'CTO', bio: 'Cloud architect with expertise in distributed systems' },
              { name: 'Mike Chen', role: 'VP Sales', bio: 'Enterprise sales leader with proven track record' },
            ].map((member, idx) => (
              <div key={idx} className="text-center">
                <div className="w-24 sm:w-28 md:w-32 h-24 sm:h-28 md:h-32 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 mx-auto mb-3 sm:mb-4 flex items-center justify-center text-4xl sm:text-5xl">
                  👤
                </div>
                <h3 className="text-base sm:text-lg md:text-xl font-bold text-white">{member.name}</h3>
                <p className="text-blue-400 font-medium text-xs sm:text-sm md:text-base">{member.role}</p>
                <p className="text-slate-400 text-xs sm:text-sm mt-2">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 bg-slate-800/50 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-white">2015</p>
              <p className="text-slate-400 mt-1 sm:mt-2 text-xs sm:text-sm md:text-base">Year Founded</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-white">10K+</p>
              <p className="text-slate-400 mt-1 sm:mt-2 text-xs sm:text-sm md:text-base">Active Users</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-white">50+</p>
              <p className="text-slate-400 mt-1 sm:mt-2 text-xs sm:text-sm md:text-base">Team Members</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-white">150+</p>
              <p className="text-slate-400 mt-1 sm:mt-2 text-xs sm:text-sm md:text-base">Countries Served</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 md:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h2 className="text-4xl font-bold text-white">Join Our Community</h2>
          <p className="text-xl text-slate-300">
            Become part of thousands of businesses trusting Minimal Topup Technologies
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full">
              <Link href="/register">Get Started</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-slate-600 text-slate-200 hover:bg-slate-800 rounded-full">
              <Link href="/landing/pricing">View Pricing</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 md:px-8 bg-slate-950 border-t border-slate-800">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-slate-400">© 2026 Minimal Topup Technologies. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
