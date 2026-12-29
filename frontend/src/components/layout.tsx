import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, CircleUserRound, Heart, Info, LogOut, MapPin, ShoppingBag, X } from 'lucide-react'
import { toast } from 'sonner'
import { isDemo } from '@/lib/api'
import { useSession } from '@/lib/session'
import { useFavorites } from '@/lib/storage'
import { countItems, useFilters } from '@/lib/presentation'
import { Loading, SearchBox } from './feedback'

function CatalogSearch({ live }: { live: boolean }) {
  const navigate = useNavigate()
  const { query, update } = useFilters()
  // Outside discovery, q belongs to the current page (e.g. the restaurant's menu).
  const [draft, setDraft] = useState('')
  function search(value: string) {
    const term = value.trim()
    if (term) navigate('/?' + new URLSearchParams({ q: term }), { replace: live })
    else if (live) navigate('/', { replace: true })
  }
  return (
    <SearchBox label="Search restaurants or dishes" value={live ? query : draft} onSubmit={search}
      onChange={text => live ? update('q', text) : setDraft(text)} />
  )
}

function Dialog({ title, children, trigger, className, testId, locked = false, onClose }: {
  title: string; children: ReactNode; trigger: ReactNode; className?: string; testId?: string
  locked?: boolean; onClose?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { key } = useLocation()
  useEffect(() => {
    if (!locked) ref.current?.close()
  }, [key])
  return (
    <>
      <button data-testid={testId} className={className} onClick={() => ref.current?.showModal()}
        aria-haspopup="dialog" aria-label={title}>{trigger}</button>
      <dialog ref={ref} aria-label={title} aria-busy={locked} onClose={onClose}
        onCancel={event => { if (locked) event.preventDefault() }}
        onClick={event => {
          if (!locked && event.target === event.currentTarget) ref.current?.close()
        }}>
        <div className="dialog-body">
          <div className="row">
            <h2>{title}</h2>
            <button aria-label="Close" className="icon" disabled={locked} onClick={() => ref.current?.close()}><X /></button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  )
}

function Account() {
  const session = useSession()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [error, setError] = useState('')
  async function leave(switchAccount: boolean) {
    if (session.busy) return
    setError('')
    try {
      await session.signOut()
      navigate(switchAccount ? '/login' : '/', { replace: true })
      toast.success('Signed out.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to sign out. Please try again.')
    }
  }
  if (session.cart.isPending) return <span className="skeleton nav-placeholder" aria-label="Checking session" />
  if (!session.cart.data) {
    const path = pathname === '/' && !search || /^\/(login|signup)$/.test(pathname)
      ? '/login'
      : '/login?redirect=' + encodeURIComponent(pathname + search)
    return <Link className="sign-in" to={path} data-testid="login-link">Sign in</Link>
  }
  return (
    <Dialog title="Your account" className="nav-account" testId="account-menu"
      locked={session.switching} onClose={() => setError('')} trigger={
      <><CircleUserRound size={21} /><span>{session.username}</span></>
    }>
      <p className="account-name">{session.username}</p>
      {session.switching && <p role="status">Signing out…</p>}
      {error && <p className="warning" role="alert">{error}</p>}
      <div className="account-actions">
        {session.switching
          ? <button disabled><ShoppingBag /> View your cart</button>
          : <Link to="/cart"><ShoppingBag /> View your cart</Link>}
        <button disabled={session.busy} onClick={() => leave(true)}><ArrowLeftRight /> Switch account</button>
        <button data-testid="logout" disabled={session.busy} onClick={() => leave(false)}><LogOut /> Log out</button>
      </div>
    </Dialog>
  )
}

function Help() {
  return (
    <Dialog title="How it works" className={isDemo ? 'nav-account' : undefined}
      trigger={isDemo ? <><Info size={19} /><span>Demo</span></> : 'How it works'}>
      <ol className="help">
        <li>Browse restaurants and save favorites on this browser.</li>
        <li>{isDemo
          ? 'Add dishes without signing in. Your demo cart stays in this browser.'
          : 'Sign in to add dishes. Your cart stays with your account.'}</li>
        <li>Review the total and place a demo order. Checkout clears your cart and displays a receipt. No payment or delivery takes place.</li>
      </ol>
    </Dialog>
  )
}

export function Layout() {
  const { ids } = useFavorites()
  const session = useSession()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <a className="skip" href="#main" onClick={event => {
        if (isDemo) {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }
      }}>Skip to content</a>
      <header>
        <div className="wrap masthead">
          <Link to="/" className="brand"><img src={import.meta.env.BASE_URL + 'favicon.svg'} width="38" height="38" alt="" />MealRoute</Link>
          <span className="location"><MapPin size={16} /> Berkeley, CA</span>
          <CatalogSearch key={pathname} live={pathname === '/'} />
          <nav aria-label="Main">
            <NavLink to="/saved" className="nav-saved" data-testid="saved-link" aria-label={'Saved restaurants, ' + ids.size}>
              <Heart size={19} /><span>Saved</span>{ids.size > 0 && <strong>{ids.size}</strong>}
            </NavLink>
            {isDemo ? <Help /> : <Account />}
            <Link to="/cart" className="button nav-cart" data-testid="cart-link"
              aria-label={'Cart, ' + countItems(session.cart.data)}>
              <ShoppingBag size={18} /><span>Cart</span><strong data-testid="cart-count">{countItems(session.cart.data)}</strong>
            </Link>
          </nav>
        </div>
      </header>
      <main className="wrap" id="main" tabIndex={-1}>
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
      <footer>
        <div className="wrap row">
          <span>MealRoute · Demo ordering</span>
          {isDemo ? <a href="https://github.com/Ke1no/MealRoute">View on GitHub ↗</a> : <Help />}
        </div>
      </footer>
    </>
  )
}
