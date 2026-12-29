import { lazy } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from '@/components/layout'
import { Empty, Failure, Loading } from '@/components/feedback'
import { DiscoverPage } from '@/pages/discover'
import { usePageTitle } from '@/lib/presentation'
import { useSession } from '@/lib/session'

const RestaurantPage = lazy(() => import('@/pages/restaurant'))
// Use Vite's build-time constant here so the demo emits no auth chunk.
const AuthPage = import.meta.env.MODE === 'demo' ? null : lazy(() => import('@/pages/auth'))
const CartPage = lazy(() => import('@/pages/cart'))

function NotFound() {
  usePageTitle('Page not found')
  return (
    <Empty title="404 · Page not found" detail="We couldn’t find that page.">
      <Link className="button" to="/">Browse restaurants</Link>
    </Empty>
  )
}

function ProtectedRoute() {
  const { cart } = useSession()
  const { pathname, search } = useLocation()
  if (cart.isPending) return <Loading />
  if (cart.isError) return <Failure error={cart.error} retry={cart.refetch} />
  if (!cart.data) return <Navigate replace to={'/login?redirect=' + encodeURIComponent(pathname + search)} />
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DiscoverPage />} />
        <Route path="saved" element={<DiscoverPage savedOnly />} />
        <Route path="restaurants/:id" element={<RestaurantPage />} />
        <Route path="login" element={AuthPage ? <AuthPage key="login" /> : <Navigate replace to="/" />} />
        <Route path="signup" element={AuthPage ? <AuthPage key="signup" signup /> : <Navigate replace to="/" />} />
        <Route element={<ProtectedRoute />}>
          <Route path="cart" element={<CartPage key="cart" mode="cart" />} />
          <Route path="checkout" element={<CartPage key="checkout" mode="checkout" />} />
          <Route path="order-confirmation" element={<CartPage key="receipt" mode="receipt" />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
