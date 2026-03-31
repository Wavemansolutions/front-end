export const MONNIFY_API_URL =
  process.env.MONNIFY_BASE_URL || 'https://api.monnify.com'

type MonnifyAccessTokenResponse = {
  requestSuccessful: boolean
  responseMessage: string
  responseCode: string
  responseBody: {
    accessToken: string
    expiresIn: number
    tokenType: string
  }
}

let cachedToken: string | null = null
let tokenExpiresAt = 0

function getMonnifyCredentials() {
  const apiKey = process.env.MONNIFY_API_KEY
  const secretKey = process.env.MONNIFY_SECRET_KEY

  if (!apiKey) {
    throw new Error('Missing MONNIFY_API_KEY')
  }

  if (!secretKey) {
    throw new Error('Missing MONNIFY_SECRET_KEY')
  }

  return { apiKey, secretKey }
}

async function getAccessToken() {
  const now = Date.now()

  if (cachedToken && tokenExpiresAt > now + 60_000) {
    return cachedToken
  }

  const { apiKey, secretKey } = getMonnifyCredentials()
  const encoded = Buffer.from(`${apiKey}:${secretKey}`).toString('base64')

  const response = await fetch(`${MONNIFY_API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${encoded}`,
      'Content-Type': 'application/json',
    },
  })

  const data = (await response.json()) as MonnifyAccessTokenResponse
  const accessToken = data?.responseBody?.accessToken

  if (!response.ok || !accessToken) {
    throw new Error(
      data?.responseMessage || 'Failed to get Monnify access token'
    )
  }

  cachedToken = accessToken
  tokenExpiresAt = now + (data.responseBody.expiresIn || 3600) * 1000

  return accessToken
}

export async function getMonnifyClient() {
  const token = await getAccessToken()

  return {
    async get(path: string) {
      const response = await fetch(`${MONNIFY_API_URL}${path}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          data?.responseMessage || data?.message || 'Monnify request failed'
        )
      }

      return { data }
    },

    async post(path: string, body: any) {
      const response = await fetch(`${MONNIFY_API_URL}${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          data?.responseMessage || data?.message || 'Monnify request failed'
        )
      }

      return { data }
    },
  }
}