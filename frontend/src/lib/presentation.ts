import { useSearchParams } from 'react-router-dom'
import type { Cart, Restaurant } from './types'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const money = (price: number) => currency.format(price)
export const countItems = (cart?: Cart | null) =>
  cart?.order_items.reduce((count, item) => count + item.quantity, 0) ?? 0

export function cuisine(restaurant: Restaurant) {
  const words = [restaurant.name, ...restaurant.menu_items.map(item => item.name)].join(' ')
  if (/pizza|pizzeria/i.test(words)) return 'Pizza'
  if (/taco|taqueria|mexican|burrito/i.test(words)) return 'Mexican'
  if (/falafel|mezze|sumac|hummus/i.test(words)) return 'Mediterranean'
  if (/sushi|thai|noodle|ramen|asian|japanese|tofu|wok/i.test(words)) return 'Asian'
  if (/burger|whopper/i.test(words)) return 'Burgers'
  if (/salad|vegan|greens|campus kitchen/i.test(words)) return 'Healthy'
  if (/gelato|bakery|dessert|cake/i.test(words)) return 'Dessert'
  return 'Other'
}

export const categories = ['All', 'Healthy', 'Asian', 'Pizza', 'Mediterranean', 'Mexican', 'Burgers', 'Dessert']

export function useFilters() {
  const [params, setParams] = useSearchParams()
  function update(name: string, value: string) {
    setParams(previous => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true })
  }
  const query = params.get('q') ?? ''
  const term = query.toLowerCase().trim()
  return { params, update, query, term }
}
