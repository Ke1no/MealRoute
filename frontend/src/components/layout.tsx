import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, CircleUserRound, Heart, LogOut, MapPin, ShoppingBag, X } from 'lucide-react'
import { toast } from 'sonner'
import { useSession } from '@/lib/session'
import { useFavorites } from '@/lib/storage'
import { countItems } from '@/lib/presentation'
import { Loading } from './feedback'

function Dialog({ title, children, trigger, className, testId }: {
  title: string; children: ReactNode; trigger: ReactNode; className?: string; testId?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  useEffect(() => { ref.current?.close() }, [pathname])
  return (
    <>
      <button data-testid={testId} className={className} onClick={() => ref.current?.showModal()}
        aria-haspopup="dialog" aria-label={title}>{trigger}</button>
      <dialog ref={ref} aria-label={title} onClick={event => {
        if (event.target === event.currentTarget) ref.current?.close()
      }}>
        <div className="dialog-body">
          <div className="row">
            <h2>{title}</h2>
            <button aria-label="Close" className="icon" onClick={() => ref.current?.close()}><X /></button>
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
  async function leave(switchAccount: boolean) {
    try {
      await session.signOut()
      navigate(switchAccount ? '/login' : '/', { replace: true })
      toast.success('Signed out.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to sign out.')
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
    <Dialog title="Your account" className="nav-account" testId="account-menu" trigger={
      <><CircleUserRound size={21} /><span>{session.username}</span></>
    }>
      <p className="account-name">{session.username}</p>
      <div className="account-actions">
        <Link to="/cart"><ShoppingBag /> View your cart</Link>
        <button disabled={session.busy} onClick={() => leave(true)}><ArrowLeftRight /> Switch account</button>
        <button data-testid="logout" disabled={session.busy} onClick={() => leave(false)}><LogOut /> Log out</button>
      </div>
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
      <a className="skip" href="#main">Skip to content</a>
      <header>
        <div className="wrap masthead">
          <Link to="/" className="brand"><img src="/favicon.svg" width="38" height="38" alt="" />MealRoute</Link>
          <span className="location"><MapPin size={16} /> Berkeley, CA</span>
          <nav aria-label="Main">
            <NavLink to="/saved" className="nav-saved" data-testid="saved-link" aria-label={'Saved restaurants, ' + ids.size}>
              <Heart size={19} /><span>Saved</span>{ids.size > 0 && <strong>{ids.size}</strong>}
            </NavLink>
            <Account />
            <Link to="/cart" className="button nav-cart" data-testid="cart-link">
              <ShoppingBag size={18} /><span>Cart</span><strong data-testid="cart-count">{countItems(session.cart.data)}</strong>
            </Link>
          </nav>
        </div>
      </header>
      <main className="wrap" id="main">
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
      <footer>
        <div className="wrap row">
          <span>MealRoute · Demo ordering</span>
          <Dialog title="How it works" trigger="How it works">
            <ol className="help">
              <li>Browse restaurants and save favorites on this browser.</li>
              <li>Sign in to add dishes. Your cart stays with your account.</li>
              <li>Review the total and place a demo order. Checkout clears your cart and displays a receipt. No payment or delivery takes place.</li>
            </ol>
          </Dialog>
        </div>
      </footer>
    </>
  )
}
