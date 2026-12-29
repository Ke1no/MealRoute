import { Component, useState, type ReactNode } from 'react'
import { ChefHat, Heart, Search, X } from 'lucide-react'
import { useFavorites } from '@/lib/storage'

export function Empty({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return (
    <section className="empty">
      <ChefHat size={36} aria-hidden="true" />
      <h2>{title}</h2>
      <p>{detail}</p>
      {children}
    </section>
  )
}

export function Failure({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <Empty title="We couldn’t load this page" detail={error.message}>
      <button className="button" onClick={() => retry()}>Try again</button>
    </Empty>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Empty title="Something went wrong" detail="Please reload MealRoute to continue.">
        <a href={import.meta.env.BASE_URL} className="button">Reload MealRoute</a>
      </Empty>
    )
  }
}

export function Loading({ count = 3 }: { count?: number }) {
  return (
    <div className="cards loading" role="status">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }, (_, index) => <div className="skeleton" key={index} />)}
    </div>
  )
}

// The illustration also covers missing photos, airplane mode and blocked CDNs.
export function FoodImage({ src, name, eager = false }: { src?: string; name: string; eager?: boolean }) {
  const [broken, setBroken] = useState('')
  const tone = name.charCodeAt(0) % 3
  return (
    <div className={'food tone-' + tone} aria-hidden="true">
      <div className="food-art"><ChefHat strokeWidth={1.5} /></div>
      {src && src !== broken && (
        <img src={src} alt="" loading={eager ? 'eager' : 'lazy'} onError={() => setBroken(src)} />
      )}
    </div>
  )
}

export function Save({ id, name }: { id: number; name: string }) {
  const { ids, toggle } = useFavorites()
  const saved = ids.has(id)
  return (
    <button className="save icon" data-testid="save-restaurant" aria-pressed={saved}
      aria-label={(saved ? 'Unsave ' : 'Save ') + name} onClick={() => toggle(id)}>
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

export function SearchBox({ value, label, onChange, onSubmit }: {
  value: string; label: string; onChange: (text: string) => void; onSubmit?: (text: string) => void
}) {
  return (
    <form className="search" role="search" aria-label={label} onSubmit={event => {
      event.preventDefault()
      onSubmit?.(value)
    }}>
      {!onSubmit && <Search size={21} aria-hidden="true" />}
      <input type="search" aria-label={label} placeholder={label} maxLength={100} enterKeyHint="search"
        value={value} onChange={event => onChange(event.target.value)} />
      {value && <button type="button" className="icon" aria-label="Clear search" onClick={() => onChange('')}><X size={17} /></button>}
      {onSubmit && <button type="submit" className="icon submit-search" aria-label="Search all restaurants"><Search size={18} /></button>}
    </form>
  )
}
