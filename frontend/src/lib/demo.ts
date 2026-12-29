import { ApiError } from './api-error'
import { localValue } from './storage'
import type { Cart, CartItem, MenuItem, Restaurant } from './types'

declare const __DEMO_CATALOG__: Restaurant[]
type Line = { id: number; item: number; quantity: number }

// The public demo uses the same pages and query cache as the signed-in app.
// Only line IDs, menu IDs and quantities are stored. Prices come from the bundled menu.
export function createDemoApi() {
  const restaurants = __DEMO_CATALOG__
  const dishes = new Map<number, { shop: number; dish: MenuItem }>()
  for (const shop of restaurants) {
    for (const dish of shop.menu_items) dishes.set(dish.id, { shop: shop.id, dish })
  }
  const key = 'mealroute.demo.cart.v1'
  const storage = localValue(key)

  function read(): Line[] {
    try {
      const rows = JSON.parse(storage.get() || '[]')
      if (!Array.isArray(rows)) return []
      const seen = new Set<number>()
      return rows.filter(row => {
        if (!row || !Number.isSafeInteger(row.id) || !dishes.has(row.item) || seen.has(row.item)
            || !Number.isSafeInteger(row.quantity) || row.quantity < 1 || row.quantity > 999) return false
        seen.add(row.item)
        return true
      })
    } catch { return [] }
  }

  function cart(lines: Line[]): Cart {
    const order_items: CartItem[] = lines.map(({ id, item, quantity }) => {
      const { shop, dish } = dishes.get(item)!
      return {
        order_item_id: id, menu_item_id: item, restaurant_id: shop, quantity, price: dish.price,
        menu_item_name: dish.name, menu_item_description: dish.description, menu_item_image_url: dish.image_url,
      }
    })
    const cents = order_items.reduce((sum, row) => sum + Math.round(row.price * 100) * row.quantity, 0)
    return { id: 1, order_items, total_price: cents / 100 }
  }

  async function update(change: (lines: Line[]) => Line[]) {
    const save = () => storage.set(JSON.stringify(change(read())))
    if (navigator.locks) await navigator.locks.request(key, save)
    else save()
  }

  async function unavailable(): Promise<never> {
    throw new Error('This demo runs without an account.')
  }

  return {
    getRestaurants: async () => restaurants,
    async getMenus(id: number) {
      const shop = restaurants.find(row => row.id === id)
      if (!shop) throw new ApiError('Restaurant not found.', 404)
      return shop.menu_items
    },
    getCart: async () => cart(read()),
    addItemToCart: (item: number) => update(lines => {
      if (!dishes.has(item)) throw new ApiError('Dish not found.', 404)
      const line = lines.find(row => row.item === item)
      if (!line) return [...lines, { id: crypto.getRandomValues(new Uint32Array(1))[0], item, quantity: 1 }]
      if (line.quantity >= 999) throw new Error('Maximum quantity reached.')
      line.quantity++
      return lines
    }),
    removeItem: (item: number) => update(lines => lines.filter(row => row.item !== item)),
    checkout: (expected: Cart) => update(lines => {
      const same = lines.length > 0 && expected.order_items.length === lines.length
        && expected.total_price === cart(lines).total_price && lines.every((line, index) => {
          const row = expected.order_items[index]
          return row.order_item_id === line.id && row.menu_item_id === line.item && row.quantity === line.quantity
        })
      if (!same) throw new ApiError('Your cart changed. Review it before placing your order.', 409)
      return []
    }),
    login: unavailable,
    logout: unavailable,
    signup: unavailable,
  }
}
