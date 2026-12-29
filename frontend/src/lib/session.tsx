import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useIsMutating, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { cartChanges, cartKey, verifySession } from './queries'
import { sessionKey } from './storage'
import type { Cart, Credentials } from './types'

function displayName(epoch: string) {
  try {
    return sessionStorage.getItem('mealroute.accountEpoch') === epoch
      ? sessionStorage.getItem('mealroute.email') || 'Account'
      : 'Account'
  } catch { return 'Account' }
}

function useSessionState() {
  const client = useQueryClient()
  const epoch = sessionKey.useValue()
  const [switching, setSwitching] = useState(false)
  const cart = useQuery({
    queryKey: cartKey(epoch),
    queryFn: ({ signal }) => verifySession(signal),
    staleTime: 15_000,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: 'always',
    enabled: !switching,
  })
  const writing = useIsMutating({ mutationKey: ['cart-write', epoch] }) > 0
  const isCurrent = () => epoch === sessionKey.get()
  const username = displayName(epoch)

  useEffect(() => {
    function refresh(event: MessageEvent) {
      if (event.data === epoch) void client.invalidateQueries({ queryKey: cartKey(epoch) })
    }
    cartChanges?.addEventListener('message', refresh)
    return () => cartChanges?.removeEventListener('message', refresh)
  }, [client, epoch])

  // Never store a password, auth cookie, cart, or receipt in web storage.
  function publish(next: Cart | null, email = '') {
    const nextEpoch = crypto.getRandomValues(new Uint32Array(4)).join('-')
    try {
      sessionStorage.setItem('mealroute.accountEpoch', nextEpoch)
      sessionStorage.setItem('mealroute.email', email)
    } catch { /* Email is only a display hint. */ }
    client.setQueryData(cartKey(nextEpoch), next)
    sessionKey.set(nextEpoch)
  }

  useEffect(() => {
    if (cart.data === null && username !== 'Account' && isCurrent()) publish(null)
  }, [cart.data, epoch, username])

  async function changeSession(credentials?: Credentials) {
    if (!isCurrent()) throw new Error('Your session changed. Try again.')
    setSwitching(true)
    try {
      await client.cancelQueries({ queryKey: cartKey(epoch) })
      if (credentials) await api.login(credentials)
      else await api.logout()

      const verified = await verifySession()
      if (!isCurrent()) throw new Error('Your session changed in another tab.')
      if (credentials && !verified) throw new Error('Sign-in could not be verified. Please allow cookies.')
      if (!credentials && verified) throw new Error('You are still signed in. Try again.')
      publish(verified, credentials?.username)
    } catch (error) {
      // A lost response may hide a successful write. Probe again before showing private data.
      if (isCurrent()) await cart.refetch()
      throw error
    } finally {
      setSwitching(false)
    }
  }

  return {
    cart,
    epoch,
    username,
    isCurrent,
    switching,
    busy: switching || writing,
    signIn: (credentials: Credentials) => changeSession(credentials),
    signOut: () => changeSession(),
  }
}

const SessionContext = createContext<ReturnType<typeof useSessionState> | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const value = useSessionState()
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('SessionProvider must wrap this route.')
  return session
}
