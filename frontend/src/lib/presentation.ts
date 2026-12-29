import { startTransition, useEffect, useOptimistic } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Cart, Restaurant } from './types'

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = 'MealRoute • ' + title
    return () => { document.title = 'MealRoute' }
  }, [title])
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const money = (price: number) => currency.format(price)
export const countItems = (cart?: Cart | null) =>
  cart?.order_items.reduce((count, item) => count + item.quantity, 0) ?? 0

// The API doesn't supply a cuisine. Keep it stable when a shop adds a dish from another cuisine.
const catalog = new Map([
  ['Campus Kitchen', 'Healthy'],
  ['Noodle House', 'Asian'],
  ['Golden Crust Pizza', 'Pizza'],
  ['Cedar & Sumac', 'Mediterranean'],
  ['Taqueria Azul', 'Mexican'],
  ['Kumo Sushi', 'Asian'],
  ['Griddle & Bun', 'Burgers'],
  ['Honeycrumb Bakery', 'Dessert'],
  ['Red Lantern Sichuan', 'Chinese'],
  ['Seoul Crunch', 'Korean'],
  ['Saffron Table', 'Indian'],
  ['Pearl & Pour', 'Café'],
])

export const categories = ['All', ...new Set(catalog.values())]

export function cuisine(restaurant: Restaurant) {
  const known = catalog.get(restaurant.name)
  if (known) return known
  const words = [restaurant.name, ...restaurant.menu_items.map(item => item.name)].join(' ')
  if (/sichuan|chinese|mapo tofu/i.test(words)) return 'Chinese'
  if (/korean|bibimbap|bulgogi/i.test(words)) return 'Korean'
  if (/indian|biryani|tikka masala/i.test(words)) return 'Indian'
  if (/caf[eé]|coffee|boba|milk tea/i.test(restaurant.name)) return 'Café'
  if (/pizza|pizzeria/i.test(words)) return 'Pizza'
  if (/taco|taqueria|mexican|burrito/i.test(words)) return 'Mexican'
  if (/falafel|mezze|sumac|hummus/i.test(words)) return 'Mediterranean'
  if (/sushi|thai|noodle|ramen|asian|japanese|tofu|wok/i.test(words)) return 'Asian'
  if (/burger|whopper/i.test(words)) return 'Burgers'
  if (/salad|vegan|greens|campus kitchen/i.test(words)) return 'Healthy'
  if (/gelato|bakery|dessert|cake/i.test(words)) return 'Dessert'
  return 'Other'
}

function searchable(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function useFilters() {
  const [url, setParams] = useSearchParams()
  // Echo each keystroke while the router commits the new URL in a transition.
  const [params, preview] = useOptimistic(url)
  function update(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    startTransition(() => {
      preview(next)
      setParams(next, { replace: true })
    })
  }
  const query = params.get('q') ?? ''
  const term = searchable(query.trim())
  const matches = (value?: string) => !term || searchable(value ?? '').includes(term)
  const clear = () => setParams({}, { replace: true })
  return { params, update, clear, query, term, matches }
}
