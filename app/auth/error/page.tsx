type SearchParams = Promise<{
  error?: string
  error_code?: string
  error_description?: string
}>

function decodeParam(value?: string) {
  if (!value) return ""
  try {
    return decodeURIComponent(value.replace(/\+/g, " "))
  } catch {
    return value
  }
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams

  const error = decodeParam(params.error)
  const errorCode = decodeParam(params.error_code)
  const errorDescription = decodeParam(params.error_description)

  const looksLikeExpired =
    errorCode === "otp_expired" ||
    errorDescription.toLowerCase().includes("expired") ||
    errorDescription.toLowerCase().includes("invalid")

  const title = looksLikeExpired
    ? "Verification link expired"
    : "Authentication error"

  const message = looksLikeExpired
    ? "This verification link is no longer valid. Please request a new confirmation email and try again."
    : "We could not complete your request. Please try again."

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-8 flex items-center gap-4">
          <img
            src="/logo.png"
            alt="Minimal Topup Technologies"
            className="h-14 w-14 rounded-md object-contain bg-black/20"
          />
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-blue-400">
              Minimal Topup Technologies
            </p>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
          <p className="text-sm leading-6 text-slate-200">{message}</p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <a
            href="/register"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-500"
          >
            Go to registration
          </a>

          <a
            href="/login"
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Go to login
          </a>
        </div>
      </div>
    </main>
  )
}