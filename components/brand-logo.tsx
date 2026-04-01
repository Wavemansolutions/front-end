import Image from 'next/image'
import Link from 'next/link'

interface BrandLogoProps {
  href?: string
  showText?: boolean
  size?: 'sm' | 'md' | 'lg'
  subtitle?: string
  className?: string
  textClassName?: string
}

const sizeMap = {
  sm: 32,
  md: 40,
  lg: 56,
}

export function BrandLogo({
  href,
  showText = true,
  size = 'md',
  subtitle = 'Bill Payment Platform',
  className = '',
  textClassName = '',
}: BrandLogoProps) {
  const logoSize = sizeMap[size]

  const content = (
    <>
      <div
        className="overflow-hidden rounded-xl border border-white/10 bg-white/5 shadow-lg"
        style={{ width: logoSize, height: logoSize }}
      >
        <Image
          src="/minimal-topup-logo.jpg"
          alt="Minimal Topup Technologies logo"
          width={logoSize}
          height={logoSize}
          className="h-full w-full object-cover"
          priority
        />
      </div>
      {showText ? (
        <div className={textClassName || ''}>
          <h1 className="text-white font-bold leading-tight text-sm sm:text-base md:text-lg">
            Minimal Topup Technologies
          </h1>
          <p className="text-slate-400 text-[11px] sm:text-xs">{subtitle}</p>
        </div>
      ) : null}
    </>
  )

  if (href) {
    return (
      <Link href={href} className={`flex items-center gap-3 ${className}`}>
        {content}
      </Link>
    )
  }

  return <div className={`flex items-center gap-3 ${className}`}>{content}</div>
}
