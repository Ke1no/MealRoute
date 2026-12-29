import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LoaderCircle, MapPin, Phone, Plus, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { Empty, Failure, FoodImage, Loading, Save, SearchBox } from '@/components/feedback'
import { api, ApiError } from '@/lib/api'
import { countItems, cuisine, money, useFilters, usePageTitle } from '@/lib/presentation'
import { useCartMutation, useMenus, useRestaurants } from '@/lib/queries'
import { useSession } from '@/lib/session'
import type { MenuItem } from '@/lib/types'

export default function RestaurantPage() {
  const { id } = useParams()
  const restaurantId = /^\d+$/.test(id ?? '') ? Number(id) : NaN
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const session = useSession()
  const restaurants = useRestaurants()
  const menu = useMenus(restaurantId)
  const add = useCartMutation(api.addItemToCart)
  const { query, term, matches, update } = useFilters()
  const cart = session.cart.data
  const count = countItems(cart)
  const login = '/login?redirect=' + encodeURIComponent(pathname + search)
  const restaurant = restaurants.data?.find(item => item.id === restaurantId)
  const missing = (restaurants.isSuccess && !restaurant) || (menu.error instanceof ApiError && menu.error.status === 404)
  usePageTitle(missing ? 'Restaurant not found' : restaurant?.name ?? 'Restaurant menu')

  async function addDish(item: MenuItem) {
    if (!cart) return navigate(login)
    try {
      await add.mutateAsync(item.id)
      if (!session.isCurrent()) return
      toast.success(item.name + ' added to cart.', {
        action: { label: 'View cart', onClick: () => navigate('/cart') },
      })
    } catch (error) {
      if (!session.isCurrent()) return
      if (error instanceof ApiError && error.status === 401) return navigate(login)
      toast.error(error instanceof Error ? error.message : 'Unable to add this dish.')
    }
  }

  if (restaurants.isPending) return <Loading />
  if (restaurants.isError) return <Failure error={restaurants.error} retry={restaurants.refetch} />
  if (!restaurant || missing) {
    return <Empty title="Restaurant not found" detail="Try another restaurant."><Link className="button" to="/">Browse restaurants</Link></Empty>
  }
  if (menu.isPending) return <Loading />
  if (menu.isError) return <Failure error={menu.error} retry={menu.refetch} />
  const dishes = menu.data.filter(dish => matches(dish.name) || matches(dish.description))

  return (
    <>
      <Link className="back" to="/"><ArrowLeft size={17} /> All restaurants</Link>
      <section className="menu-banner">
        <div className="menu-info">
          <p className="eyebrow">{cuisine(restaurant)}</p>
          <h1>{restaurant.name}</h1>
          {restaurant.address && <p className="address"><MapPin size={16} />{restaurant.address}</p>}
          {restaurant.phone && <a className="address" href={'tel:' + restaurant.phone}><Phone size={16} />{restaurant.phone}</a>}
        </div>
        <FoodImage src={restaurant.image_url} name={restaurant.name} eager />
        <Save id={restaurantId} name={restaurant.name} />
      </section>
      <div className="row menu-heading">
        <div className="row">
          <h2 aria-live="polite">Menu <span className="result-count">{dishes.length}</span></h2>
          {term && dishes.length > 0 && dishes.length < menu.data.length && (
            <button className="menu-reset" onClick={() => update('q', '')}>Show all {menu.data.length} items</button>
          )}
        </div>
        <SearchBox value={query} label="Search this menu" onChange={value => update('q', value)} />
      </div>
      {dishes.length === 0 && (
        <Empty title="No dishes found" detail={term ? 'Try another search.' : 'Please check again later.'}>
          {term && <button className="button" onClick={() => update('q', '')}>Clear search</button>}
        </Empty>
      )}
      <div className="dishes">
        {dishes.map(dish => (
          <article key={dish.id} className="dish">
            <FoodImage src={dish.image_url} name={dish.name} />
            <div className="dish-info">
              <h3>{dish.name}</h3>
              {dish.description && <p>{dish.description}</p>}
              <div className="row">
                <strong>{money(dish.price)}</strong>
                <button className="add icon" aria-label={'Add ' + dish.name + ' to cart'} data-testid="add-item"
                  disabled={session.busy || session.cart.isPending || add.isPending} onClick={() => addDish(dish)}>
                  {add.isPending && add.variables === dish.id ? <LoaderCircle className="spin" /> : <Plus size={21} />}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {cart && count > 0 && (
        <Link to="/cart" className="button floating-cart">
          <ShoppingBag size={19} /> View cart ({count}) <strong>{money(cart.total_price)}</strong> <ArrowRight size={18} />
        </Link>
      )}
    </>
  )
}
