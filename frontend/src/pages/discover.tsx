import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowUpDown, MapPin } from 'lucide-react'
import { Empty, Failure, FoodImage, Loading, Save, SearchBox } from '@/components/feedback'
import { categories, cuisine, money, useFilters } from '@/lib/presentation'
import { useRestaurants } from '@/lib/queries'
import { useFavorites } from '@/lib/storage'
import type { Restaurant } from '@/lib/types'

function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const { id, name, address, image_url, menu_items } = restaurant
  const cheapest = Math.min(...menu_items.map(item => item.price))
  const category = cuisine(restaurant)
  return (
    <article className="restaurant-card">
      <Link to={'/restaurants/' + id} data-testid="restaurant-card">
        <FoodImage src={image_url || menu_items.find(item => item.image_url)?.image_url} name={name} />
        <div className="card-text">
          <div className="card-caption">
            {category === 'Other' ? 'Restaurant' : category}
            {menu_items.length > 0 && <span>From {money(cheapest)}</span>}
          </div>
          <div className="row"><h3>{name}</h3><ArrowUpRight size={19} /></div>
          {address && <p className="address"><MapPin size={15} />{address}</p>}
        </div>
      </Link>
      <Save id={id} name={name} />
    </article>
  )
}

export function DiscoverPage({ savedOnly = false }: { savedOnly?: boolean }) {
  const restaurants = useRestaurants()
  const { ids } = useFavorites()
  const { params, query, term, update } = useFilters()
  const sort = params.get('sort') || ''
  const category = params.get('category') || 'All'
  if (restaurants.isError) return <Failure error={restaurants.error} retry={restaurants.refetch} />
  const available = (restaurants.data ?? []).filter(item => !savedOnly || ids.has(item.id))
  // The aggregate endpoint already includes every menu, so filtering never fans out into N requests.
  const filtered = available.filter(item => {
    const kind = cuisine(item)
    if (category !== 'All' && category !== kind) return false
    return [item.name, kind, item.address, ...item.menu_items.map(dish => dish.name)]
      .some(value => value?.toLowerCase().includes(term))
  })
  if (sort === 'name' || sort === 'reverse') {
    filtered.sort((a, b) => a.name.localeCompare(b.name) * (sort === 'name' ? 1 : -1))
  }
  return (
    <>
      <section className="intro">
        <div>
          <p className="eyebrow">{savedOnly ? 'Your collection' : 'Berkeley, California'}</p>
          <h1>{savedOnly ? 'Saved restaurants' : <>What are you <em>craving?</em></>}</h1>
        </div>
        <SearchBox value={query} label="Search restaurants or dishes" onChange={value => update('q', value)} />
      </section>
      <div className="categories" role="group" aria-label="Browse by cuisine">
        {categories.map(name => (
          <button key={name} aria-pressed={category === name}
            onClick={() => update('category', name === 'All' ? '' : name)}>{name}</button>
        ))}
      </div>
      {restaurants.isPending ? <Loading /> : (
        <section>
          <div className="row section-heading">
            <h2 aria-live="polite">{term || category !== 'All' ? 'Results' : savedOnly ? 'Favorites' : 'All restaurants'}
              <span className="result-count">{filtered.length}</span>
            </h2>
            <label className="sort">
              <ArrowUpDown size={15} />
              <select value={sort} aria-label="Sort restaurants" onChange={event => update('sort', event.target.value)}>
                <option value="">Recommended</option>
                <option value="name">Name A–Z</option>
                <option value="reverse">Name Z–A</option>
              </select>
            </label>
          </div>
          {savedOnly && !available.length ? (
            <Empty title="No favorites yet" detail="Tap the heart on a restaurant to save it in this browser.">
              <Link className="button" to="/">Browse restaurants</Link>
            </Empty>
          ) : filtered.length === 0 ? (
            <Empty title="No restaurants found" detail="Try another cuisine or search for a dish.">
              <Link className="button" to={savedOnly ? '/saved' : '/'}>Clear filters</Link>
            </Empty>
          ) : (
            <div className="cards">{filtered.map(item => <RestaurantCard key={item.id} restaurant={item} />)}</div>
          )}
        </section>
      )}
    </>
  )
}
