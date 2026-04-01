import { LandingHeader } from '@/components/landing/header'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function PricingPage() {
  const plans = [
    {
      name: 'Starter',
      price: '$29',
      period: '/month',
      description: 'Perfect for small teams',
      features: [
        '5 Extensions',
        '1,000 SMS/month',
        'Basic Analytics',
        'Email Support',
        'Wallet Management',
      ],
      cta: 'Start Free Trial',
      popular: false,
    },
    {
      name: 'Professional',
      price: '$99',
      period: '/month',
      description: 'For growing businesses',
      features: [
        '20 Extensions',
        '10,000 SMS/month',
        'Advanced Analytics',
        'Priority Support',
        'Wallet & VoIP',
        'Virtual Numbers',
        'Flight Booking',
      ],
      cta: 'Start Free Trial',
      popular: true,
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      period: 'pricing',
      description: 'For large organizations',
      features: [
        'Unlimited Extensions',
        'Unlimited SMS',
        'Custom Analytics',
        '24/7 Dedicated Support',
        'All Services Included',
        'API Access',
        'Custom Integrations',
        'SLA Guarantee',
      ],
      cta: 'Contact Sales',
      popular: false,
    },
  ]

  return (
    <div className="bg-slate-900 min-h-screen">
      <LandingHeader />

      {/* Pricing Hero */}
      <section className="pt-20 sm:pt-28 md:pt-32 pb-12 sm:pb-16 md:pb-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center space-y-4 sm:space-y-6">
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-bold text-white leading-tight">
            Simple, Transparent{' '}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Pricing
            </span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-3xl mx-auto px-2 sm:px-0">
            Choose the perfect plan for your business. No hidden fees, cancel anytime.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
            {plans.map((plan, idx) => (
              <div
                key={idx}
                className={`rounded-xl sm:rounded-2xl transition-all ${
                  plan.popular
                    ? 'ring-2 ring-blue-500 bg-slate-800 relative md:scale-105'
                    : 'bg-slate-800/50 border border-slate-700'
                } p-5 sm:p-6 md:p-8`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 sm:-top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-3 sm:px-4 py-1 rounded-full text-xs sm:text-sm font-bold">
                    Most Popular
                  </div>
                )}
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">{plan.name}</h3>
                <p className="text-slate-400 text-xs sm:text-sm mb-4 sm:mb-6">{plan.description}</p>
                <div className="mb-4 sm:mb-6">
                  <span className="text-4xl sm:text-5xl font-bold text-white">{plan.price}</span>
                  <span className="text-slate-400 text-xs sm:text-sm">/{plan.period}</span>
                </div>
                <Button
                  asChild
                  size="lg"
                  className={`w-full rounded-full mb-6 sm:mb-8 text-sm sm:text-base ${
                    plan.popular
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-slate-700 hover:bg-slate-600 text-white'
                  }`}
                >
                  <Link href="/register">{plan.cta}</Link>
                </Button>
                <ul className="space-y-3 sm:space-y-4">
                  {plan.features.map((feature, fidx) => (
                    <li key={fidx} className="flex items-center gap-3 text-slate-300 text-xs sm:text-sm">
                      <span className="text-green-400 flex-shrink-0">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 bg-slate-800/50 w-full">
        <div className="max-w-3xl mx-auto w-full">
          <h2 className="text-2xl sm:text-4xl font-bold text-white text-center mb-8 sm:mb-12 md:mb-16">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4 sm:space-y-6">
            {[
              {
                q: 'Can I change my plan anytime?',
                a: 'Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately.',
              },
              {
                q: 'Is there a contract?',
                a: 'No, we don\'t have long-term contracts. Cancel anytime from your account settings.',
              },
              {
                q: 'Do you offer refunds?',
                a: 'We offer a 30-day money-back guarantee if you\'re not satisfied with our service.',
              },
              {
                q: 'What payment methods do you accept?',
                a: 'We accept all major credit cards, bank transfers, and PayPal.',
              },
              {
                q: 'Do you have a free trial?',
                a: 'Yes, all plans include a 14-day free trial. No credit card required.',
              },
              {
                q: 'Is my data secure?',
                a: 'We use bank-level encryption and comply with international security standards.',
              },
            ].map((faq, idx) => (
              <div key={idx} className="p-4 sm:p-6 rounded-lg bg-slate-700/40 border border-slate-700">
                <h3 className="text-base sm:text-lg font-bold text-white mb-2 sm:mb-3">{faq.q}</h3>
                <p className="text-slate-300 text-sm sm:text-base">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 w-full">
        <div className="max-w-4xl mx-auto w-full text-center space-y-4 sm:space-y-6">
          <h2 className="text-2xl sm:text-4xl font-bold text-white">Ready to get started?</h2>
          <p className="text-base sm:text-lg md:text-xl text-slate-300">
            Join thousands of businesses using Minimal Topup Technologies
          </p>
          <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full text-sm sm:text-base">
            <Link href="/register">Start Your Free Trial</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 sm:py-12 px-4 sm:px-6 md:px-8 bg-slate-950 border-t border-slate-800 w-full">
        <div className="max-w-7xl mx-auto w-full text-center">
          <p className="text-slate-400 text-xs sm:text-sm">© 2026 Minimal Topup Technologies. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
