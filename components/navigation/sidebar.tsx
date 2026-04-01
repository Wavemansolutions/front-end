'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

export function SidebarNavigation() {
  const [open, setOpen] = useState(false);

  const services = [
    {
      title: 'Dashboard',
      href: '/dashboard',
      icon: '📊',
    },
    {
      title: 'Wallet',
      href: '/dashboard/wallet',
      icon: '💳',
    },
    {
      title: 'Extensions',
      href: '/dashboard/extensions',
      icon: '☎️',
    },
    {
      title: 'SMS',
      href: '/dashboard/sms',
      icon: '💬',
    },
    {
      title: 'Profile',
      href: '/dashboard/profile',
      icon: '👤',
    },
    {
      title: 'About',
      href: '/#about',
      icon: 'ℹ️',
    },
    {
      title: 'Pricing',
      href: '/#pricing',
      icon: '💰',
    },
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden fixed left-4 top-4 z-40 rounded-lg hover:bg-primary/10"
          aria-label="Toggle menu"
        >
          <svg
            className="w-6 h-6 transition-transform"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="w-64 p-0 border-r">
        <div className="h-full flex flex-col bg-gradient-to-b from-primary/5 to-background">
          {/* Header */}
          <div className="p-6 border-b bg-background/50 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-sm font-bold">
                T
              </div>
              <h2 className="text-lg font-bold text-foreground">Services</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Quick access menu
            </p>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
            {services.map((service) => (
              <Link
                key={service.href}
                href={service.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-foreground hover:bg-primary/20 transition-all hover:translate-x-1 group"
              >
                <span className="text-lg group-hover:scale-120">
                  {service.icon}
                </span>
                <span className="font-medium text-sm">{service.title}</span>
              </Link>
            ))}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t bg-background/50 backdrop-blur-sm">
            <p className="text-xs text-muted-foreground text-center">
              © 2026 Minimal Topup Technologies
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
