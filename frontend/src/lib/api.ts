import type { Restaurant, MenuItem, Cart, Credentials, SignupInput } from './types'
import { ApiError } from './api-error'
import { createDemoApi } from './demo'

export { ApiError }
export const isDemo = import.meta.env.MODE === 'demo'

const base = isDemo ? '' : (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

function explain(status: number, path: string) {
  if (status === 401) return path === '/login'
    ? 'The email or password is incorrect.'
    : 'Please sign in again to continue.'
  if (status === 403) return 'Your session changed. Refresh the page and try again.'
  if (status === 409 && path === '/signup') return 'An account with this email already exists.'
  if (status === 409 && path === '/cart/checkout') return 'Your cart changed. Review it before placing your order.'
  if (status === 400 && path === '/signup') return 'Please check your email, name and password.'
  if (status === 404) return 'This item is no longer available.'
  if (status === 429) return 'Too many attempts. Please wait a moment.'
  return 'MealRoute could not complete this request. Please try again.'
}

async function request(path: string, options: RequestInit): Promise<Response> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  let response: Response
  try {
    const timeout = AbortSignal.timeout(15_000)
    response = await fetch(base + path, {
      ...options,
      headers,
      credentials: 'include',
      signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
    })
  } catch {
    throw new ApiError('Could not reach MealRoute. Check your connection and try again.', 0)
  }
  if (response.redirected) throw new ApiError(explain(401, path), 401)
  if (!response.ok) throw new ApiError(explain(response.status, path), response.status)
  return response
}

async function read<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await request(path, { signal, cache: 'no-store' })
  try {
    if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error()
    return await response.json() as T
  } catch {
    throw new ApiError('Unexpected response from MealRoute. Please try again.', 502)
  }
}

async function csrf(refresh: boolean) {
  const cookie = document.cookie.split('; ').find(field => field.startsWith('XSRF-TOKEN='))
  if (cookie && !refresh) return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length))
  return (await read<{ token: string }>('/csrf')).token
}

async function write(path: string, body?: URLSearchParams | object, method = 'POST') {
  const form = body instanceof URLSearchParams
  const headers = new Headers()
  if (body && !form) headers.set('Content-Type', 'application/json')
  // Login and logout rotate the token. Only retry explicit CSRF rejections.
  for (const retry of [false, true]) {
    headers.set('X-XSRF-TOKEN', await csrf(retry))
    try {
      await request(path, { method, headers, body: form ? body : JSON.stringify(body) })
      return
    } catch (error) {
      if (retry || !(error instanceof ApiError && error.status === 403)) throw error
    }
  }
}

const serverApi = {
  getRestaurants: (signal?: AbortSignal) => read<Restaurant[]>('/restaurants/menu', signal),
  getMenus: (id: number, signal?: AbortSignal) => read<MenuItem[]>('/restaurant/' + id + '/menu', signal),
  getCart: (signal?: AbortSignal) => read<Cart>('/cart', signal),
  login: ({ username, password }: Credentials) => write('/login', new URLSearchParams({ username, password })),
  signup: (input: SignupInput) => write('/signup', input),
  logout: () => write('/logout'),
  addItemToCart: (id: number) => write('/cart', { menu_id: id }),
  removeItem: (id: number) => write('/cart/' + id, undefined, 'DELETE'),
  checkout: (cart: Cart) => write('/cart/checkout', {
    total_price: cart.total_price,
    quantities: Object.fromEntries(cart.order_items.map(item => [item.order_item_id, item.quantity])),
  }),
}

export const api: typeof serverApi = isDemo ? createDemoApi() : serverApi
