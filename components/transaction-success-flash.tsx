'use client'

import { useEffect, useMemo } from 'react'

interface TransactionSuccessFlashProps {
  open: boolean
  title?: string
  subtitle?: string
  playSound?: boolean
  showConfetti?: boolean
  onClose: () => void
}

type ConfettiPiece = {
  id: number
  left: string
  delay: string
  duration: string
  rotate: string
}

export default function TransactionSuccessFlash({
  open,
  title = 'Payment Successful',
  subtitle = 'Your transaction was completed successfully.',
  playSound = true,
  showConfetti = true,
  onClose,
}: TransactionSuccessFlashProps) {
  const confetti = useMemo<ConfettiPiece[]>(
    () =>
      Array.from({ length: 18 }).map((_, index) => ({
        id: index,
        left: `${5 + index * 5}%`,
        delay: `${(index % 6) * 0.06}s`,
        duration: `${1.4 + (index % 5) * 0.18}s`,
        rotate: `${(index % 2 === 0 ? 1 : -1) * (20 + index * 7)}deg`,
      })),
    []
  )

  useEffect(() => {
    if (!open) return

    if (playSound && typeof window !== 'undefined') {
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

        if (AudioContextClass) {
          const audioContext = new AudioContextClass()
          const oscillator = audioContext.createOscillator()
          const gainNode = audioContext.createGain()

          oscillator.type = 'sine'
          oscillator.frequency.setValueAtTime(740, audioContext.currentTime)
          oscillator.frequency.exponentialRampToValueAtTime(980, audioContext.currentTime + 0.14)

          gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime)
          gainNode.gain.exponentialRampToValueAtTime(0.12, audioContext.currentTime + 0.02)
          gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.35)

          oscillator.connect(gainNode)
          gainNode.connect(audioContext.destination)

          oscillator.start()
          oscillator.stop(audioContext.currentTime + 0.36)

          oscillator.onended = () => {
            audioContext.close().catch(() => {})
          }
        }
      } catch {
        //
      }
    }
  }, [open, playSound])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 backdrop-blur-sm px-4">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
          aria-label="Close success popup"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {showConfetti && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {confetti.map((piece, index) => (
              <span
                key={piece.id}
                className={`absolute top-[-10%] h-3 w-2 rounded-full ${
                  index % 4 === 0
                    ? 'bg-green-400'
                    : index % 4 === 1
                    ? 'bg-emerald-300'
                    : index % 4 === 2
                    ? 'bg-lime-300'
                    : 'bg-cyan-300'
                } animate-[confettiFall_linear_forwards]`}
                style={{
                  left: piece.left,
                  animationDelay: piece.delay,
                  animationDuration: piece.duration,
                  transform: `rotate(${piece.rotate})`,
                }}
              />
            ))}
          </div>
        )}

        <div className="relative flex flex-col items-center text-center">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <div className="absolute h-32 w-32 rounded-full bg-green-300/60 animate-ping" />
            <div className="absolute h-24 w-24 rounded-full bg-green-400/70" />
            <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-green-500 shadow-lg">
              <svg
                className="h-10 w-10 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth={4}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>

          <h2 className="mt-6 text-3xl font-bold text-slate-900">{title}</h2>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
        </div>

        <style jsx>{`
          @keyframes confettiFall {
            0% {
              transform: translateY(-20px) rotate(0deg);
              opacity: 0;
            }
            10% {
              opacity: 1;
            }
            100% {
              transform: translateY(360px) rotate(300deg);
              opacity: 0;
            }
          }
        `}</style>
      </div>
    </div>
  )
}