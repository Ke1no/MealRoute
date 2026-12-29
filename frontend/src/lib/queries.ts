import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from './api'
import { sessionKey } from './storage'

export function useRestaurants() {
  return useQuery({
    queryKey: ['restaurants'],
    queryFn: ({ signal }) => api.getRestaurants(signal),
    staleTime: 60_000,
  })
}

export function useMenus(id: number) {
  return useQuery({
    queryKey: ['menus', id],
    queryFn: ({ signal }) => api.getMenus(id, signal),
    enabled: Number.isSafeInteger(id) && id > 0,
    staleTime: 60_000,
  })
}

export async function verifySession(signal?: AbortSignal) {
  try {
    return await api.getCart(signal)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const cartKey = (epoch: string) => ['cart', epoch] as const

// Only invalidate other tabs. Each tab reads the cart from its authenticated session.
export const cartChanges = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('mealroute.cart')

export function useCartMutation<T>(perform: (input: T) => Promise<void>) {
  const client = useQueryClient()
  const epoch = sessionKey.useValue()
  return useMutation({
    mutationKey: ['cart-write', epoch],
    mutationFn: async (input: T) => {
      if (epoch !== sessionKey.get()) throw new Error('Your session changed. Please try again.')
      await perform(input)
    },
    retry: false,
    onSettled: async (_, error) => {
      if (epoch !== sessionKey.get()) return
      if (!error) cartChanges?.postMessage(epoch)
      const queryKey = cartKey(epoch)
      if (error instanceof ApiError && error.status === 401) {
        await client.cancelQueries({ queryKey })
        client.setQueryData(queryKey, null)
      } else {
        await client.invalidateQueries({ queryKey })
      }
    },
  })
}
