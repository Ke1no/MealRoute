import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Empty, FoodImage } from '@/components/feedback'
import { api, ApiError } from '@/lib/api'
import { useCartMutation } from '@/lib/queries'
import { useSession } from '@/lib/session'
import { countItems, money, usePageTitle } from '@/lib/presentation'
import type { Cart } from '@/lib/types'

type Mode = 'cart' | 'checkout' | 'receipt'
type Receipt = { epoch: string; snapshot: Cart; placedAt: string }
const localTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export default function CartPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const session = useSession()
  const placing = useRef(false)
  const [uncertain, setUncertain] = useState(false)
  const remove = useCartMutation(api.removeItem)
  const order = useCartMutation(api.checkout)
  const receipt = mode === 'receipt'
  const checkout = mode === 'checkout'
  const state = location.state as Receipt | null
  const cart = receipt
    ? (state?.epoch === session.epoch ? state?.snapshot : null)
    : session.cart.data
  const count = countItems(cart)
  const title = receipt ? 'Order confirmed' : checkout ? 'Checkout' : 'Your cart'
  usePageTitle(receipt && !count ? 'No receipt available' : title)
  const placedAt = receipt && cart && state?.placedAt ? new Date(state.placedAt) : null

  async function confirm(snapshot: Cart) {
    if (placing.current || session.busy || uncertain) return
    placing.current = true
    const items = structuredClone(snapshot)
    try {
      await order.mutateAsync(items)
      if (!session.isCurrent()) return
      const receiptState: Receipt = { epoch: session.epoch, snapshot: items, placedAt: new Date().toISOString() }
      navigate('/order-confirmation', { state: receiptState, replace: true })
    } catch (error) {
      if (!session.isCurrent()) return
      if (error instanceof ApiError && error.status === 409) {
        navigate('/cart', { replace: true })
        toast.error(error.message)
      } else {
        setUncertain(true)
      }
    }
  }

  async function deleteLine(id: number) {
    try {
      await remove.mutateAsync(id)
      if (session.isCurrent()) toast.success('Item removed.')
    } catch (error) {
      if (session.isCurrent()) toast.error(error instanceof Error ? error.message : 'Unable to remove item.')
    }
  }

  if (uncertain) return (
    <Empty title="We couldn’t verify checkout" detail="Your order may already have gone through. Check your cart before placing another one.">
      <Link to="/cart" className="button">Check your cart</Link>
    </Empty>
  )
  if ((!cart || !count) && !placing.current) return (
    <Empty title={receipt ? 'No receipt available' : 'Your cart is empty'}
      detail={receipt ? 'Receipts are only available during the session that placed the order.' : 'Add a dish from a restaurant to get started.'}>
      <Link className="button" to="/">Browse restaurants</Link>
    </Empty>
  )
  if (!cart || !count) return <p role="status">Confirming order…</p>

  return (
    <>
      {!receipt && (
        <Link to={checkout ? '/cart' : '/'} className="back">
          <ArrowLeft size={17} />{checkout ? 'Back to cart' : 'Keep browsing'}
        </Link>
      )}
      {receipt && <div className="success-mark"><Check size={30} /></div>}
      <h1>{title}</h1>
      {receipt && <p className="subtitle">Your demo order is complete. No payment was taken.</p>}
      <div className="order-layout">
        <section aria-label="Dishes" className="lines">
          {cart.order_items.map(item => (
            <article key={item.order_item_id} className="line">
              <FoodImage src={item.menu_item_image_url} name={item.menu_item_name} />
              <div>
                <h3>{item.menu_item_name}</h3>
                <p>{item.quantity} × {money(item.price)}</p>
              </div>
              <strong>{money(item.price * item.quantity)}</strong>
              {mode === 'cart' && (
                <button className="icon remove" data-testid="remove-item" disabled={session.busy}
                  aria-label={'Remove all ' + item.menu_item_name} onClick={() => deleteLine(item.menu_item_id)}>
                  <Trash2 size={18} />
                </button>
              )}
            </article>
          ))}
        </section>
        <aside className="summary">
          <h2>{receipt ? 'Receipt' : 'Order summary'}</h2>
          {placedAt && Number.isFinite(placedAt.getTime()) && (
            <div className="row placed-at"><span>Placed</span>
              <time dateTime={placedAt.toISOString()}>{localTime.format(placedAt)}</time>
            </div>
          )}
          <div className="row"><span>Total items</span><span>{count}</span></div>
          <div className="row total"><strong>Total</strong><strong>{money(cart.total_price)}</strong></div>
          {receipt ? (
            <Link to="/" className="button">Browse restaurants</Link>
          ) : checkout ? (
            <>
              <p>This demo clears your cart. No payment or delivery takes place.</p>
              <button className="button" data-testid="place-order"
                onClick={() => confirm(cart)} disabled={session.busy || session.cart.isFetching || order.isPending}>
                {order.isPending ? 'Placing order…' : 'Place order'}<ArrowRight size={18} />
              </button>
            </>
          ) : (
            <Link to="/checkout" className="button" data-testid="checkout">Checkout<ArrowRight size={18} /></Link>
          )}
        </aside>
      </div>
    </>
  )
}
