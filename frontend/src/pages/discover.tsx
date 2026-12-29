import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowUpDown, MapPin } from 'lucide-react'
import { Empty, Failure, FoodImage, Loading, Save, SearchBox } from '@/components/feedback'
import { categories, cuisine, money, useFilters, usePageTitle } from '@/lib/presentation'
import { useRestaurants } from '@/lib/queries'
import { useFavorites } from '@/lib/storage'
import type { MenuItem, Restaurant } from '@/lib/types'

interface RestaurantResult {
  restaurant: Restaurant
  kind: string
  match?: MenuItem
}

function RestaurantCard({ restaurant, kind, match, query }: RestaurantResult & { query: string }) {
  const { id, name, address, image_url, menu_items } = restaurant
  const cheapest = Math.min(...menu_items.map(item => item.price))
  const search = match ? '?' + new URLSearchParams({ q: query.trim() }) : ''
  return (
    <article className="restaurant-card">
      <Link to={'/restaurants/' + id + search} data-testid="restaurant-card">
        <FoodImage src={match?.image_url || image_url || menu_items.find(item => item.image_url)?.image_url} name={name} />
        <div className="card-text">
          <div className="card-caption">
            {kind === 'Other' ? 'Restaurant' : kind}
            <span>{menu_items.length} {menu_items.length === 1 ? 'item' : 'items'}</span>
            {!match && menu_items.length > 0 && <span>From {money(cheapest)}</span>}
          </div>
          <div className="row"><h3>{name}</h3><ArrowUpRight size={19} /></div>
          {match ? (
            <p className="row dish-match">{match.name}<strong>{money(match.price)}</strong></p>
          ) : address && <p className="address"><MapPin size={15} />{address}</p>}
        </div>
      </Link>
      <Save id={id} name={name} />
    </article>
  )
}

export function DiscoverPage({ savedOnly = false }: { savedOnly?: boolean }) {
  const restaurants = useRestaurants()
  const { ids } = useFavorites()
  const { params, query, term, matches, update, clear } = useFilters()
  const sort = params.get('sort') || ''
  const category = params.get('category') || 'All'
  const active = !!query || category !== 'All' || !!sort
  usePageTitle(savedOnly ? 'Saved restaurants' : term ? 'Search results' : 'Browse restaurants')
  if (restaurants.isError) return <Failure error={restaurants.error} retry={restaurants.refetch} />
  const available = (restaurants.data ?? []).filter(item => !savedOnly || ids.has(item.id))
  // The aggregate endpoint already includes every menu, so filtering never fans out into N requests.
  const filtered = available.flatMap(restaurant => {
    const kind = cuisine(restaurant)
    if (category !== 'All' && category !== kind) return []
    const match = term ? restaurant.menu_items.find(dish => matches(dish.name)) : undefined
    if (!match && ![restaurant.name, kind, restaurant.address].some(matches)) return []
    return [{ restaurant, kind, match }]
  })
  if (sort === 'name' || sort === 'reverse') {
    filtered.sort((a, b) => a.restaurant.name.localeCompare(b.restaurant.name) * (sort === 'name' ? 1 : -1))
  }
  return (
    <>
      <section className="intro">
        <div>
          <p className="eyebrow">{savedOnly ? 'Your collection' : 'Berkeley, California'}</p>
          <h1>{savedOnly ? 'Saved restaurants' : <>What are you <em>craving?</em></>}</h1>
        </div>
        {savedOnly && <SearchBox value={query} label="Search saved restaurants" onChange={value => update('q', value)} />}
      </section>
      <div className="categories" role="group" aria-label="Browse by cuisine">
        {categories.map(name => (
          <button key={name} aria-pressed={category === name}
            onClick={() => update('category', name === 'All' ? '' : name)}>{name}</button>
        ))}
      </div>
      {restaurants.isPending ? <Loading count={savedOnly ? Math.min(ids.size, 6) : 6} /> : (
        <section>
          <div className="row section-heading">
            <h2 aria-live="polite">{term || category !== 'All' ? 'Results' : savedOnly ? 'Favorites' : 'All restaurants'}
              <span className="result-count">{filtered.length}</span>
            </h2>
            {active && (filtered.length > 0 || !available.length) && (
              <button className="menu-reset" onClick={clear}>Clear filters</button>
            )}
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
              {active && <button className="button" onClick={clear}>Clear filters</button>}
            </Empty>
          ) : (
            <div className="cards">
              {filtered.map(result => <RestaurantCard key={result.restaurant.id} {...result} query={query} />)}
            </div>
          )}
        </section>
      )}
    </>
  )
}
