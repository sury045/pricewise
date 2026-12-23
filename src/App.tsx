import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownUp, ArrowRight, CheckCircle2, ChevronDown, Laptop,
  Search, ShieldCheck, Smartphone, SlidersHorizontal, Headphones,
  X, RefreshCw, AlertCircle, Heart, ExternalLink
} from 'lucide-react'

type Offer = {
  id: number
  store: string
  price: number
  delivery: number
  product_url: string | null
  in_stock: boolean
}
type Product = {
  id: number
  name: string
  brand: string
  category: string
  description: string
  image_url: string
  offers: Offer[]
}
const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const money = (amount: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(amount)

const categories = [
  { label: 'All products', icon: SlidersHorizontal },
  { label: 'Smartphones', icon: Smartphone },
  { label: 'Laptops', icon: Laptop },
  { label: 'Audio', icon: Headphones },
]

const total = (offer: Offer) => offer.price + offer.delivery

// In-stock offers, cheapest first, optionally limited to one store.
const offersFor = (product: Product, store = 'All stores') => product.offers
  .filter(o => o.in_stock && (store === 'All stores' || o.store === store))
  .sort((a, b) => total(a) - total(b))

const bestTotal = (product: Product, store?: string) => {
  const best = offersFor(product, store)[0]
  return best ? total(best) : Number.POSITIVE_INFINITY
}

// Difference between the dearest and cheapest in-stock offer.
const saving = (product: Product) => {
  const offers = offersFor(product)
  return offers.length > 1 ? total(offers[offers.length - 1]) - total(offers[0]) : 0
}

const SAVED_KEY = 'pricewise.saved'
const readSaved = (): number[] => {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
    return Array.isArray(value) ? value.filter(Number.isInteger) : []
  } catch { return [] }
}

// Native <dialog> gives focus trapping, Escape to close and focus return.
function Modal({ onClose, wide, children }: { onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])
  return (
    <dialog ref={ref} className={`comparison-modal ${wide ? 'wide' : ''}`} aria-labelledby="modal-title"
      onClose={onClose} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="modal-body">
        <button className="close-modal" onClick={() => ref.current?.close()} aria-label="Close"><X size={20}/></button>
        {children}
      </div>
    </dialog>
  )
}

function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [category, setCategory] = useState('All products')
  const [selected, setSelected] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [storeFilter, setStoreFilter] = useState('All stores')
  const [sortBy, setSortBy] = useState('saving')
  const [budget, setBudget] = useState(0)
  const [saved, setSaved] = useState<number[]>(readSaved)
  const [savedOnly, setSavedOnly] = useState(false)
  const [compare, setCompare] = useState<Product[]>([])
  const [comparing, setComparing] = useState(false)
  const latestRequest = useRef(0)

  useEffect(() => {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)) } catch { /* storage blocked */ }
  }, [saved])

  const toggleSaved = (id: number) => setSaved(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id])
  const toggleCompare = (product: Product) => setCompare(list =>
    list.some(p => p.id === product.id) ? list.filter(p => p.id !== product.id)
      : list.length < 3 ? [...list, product] : list)

  async function loadProducts(search = '', selectedCategory = category) {
    const request = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('q', search.trim())
      if (selectedCategory !== 'All products') params.set('category', selectedCategory)
      const response = await fetch(`${API_BASE}/api/products?${params.toString()}`)
      if (!response.ok) throw new Error(`Server returned ${response.status}`)
      const data: Product[] = await response.json()
      if (request === latestRequest.current) setProducts(data)
    } catch {
      if (request !== latestRequest.current) return
      setError('Could not connect to the PriceWise API. Start the Python backend, then refresh this page.')
      setProducts([])
    } finally {
      if (request === latestRequest.current) setLoading(false)
    }
  }

  useEffect(() => { void loadProducts() }, [])

  const visibleProducts = useMemo(() => {
    const filtered = products.filter(product =>
      (storeFilter === 'All stores' || offersFor(product, storeFilter).length > 0) &&
      (!budget || bestTotal(product, storeFilter) <= budget) &&
      (!savedOnly || saved.includes(product.id)))
    return filtered.sort((a, b) => {
      if (sortBy === 'price-low') return bestTotal(a, storeFilter) - bestTotal(b, storeFilter)
      if (sortBy === 'price-high') return bestTotal(b, storeFilter) - bestTotal(a, storeFilter)
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      return saving(b) - saving(a)
    })
  }, [products, storeFilter, sortBy, budget, savedOnly, saved])

  function runSearch(term: string) {
    setQuery(term)
    setSubmittedQuery(term)
    setSavedOnly(false)
    void loadProducts(term, category)
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    runSearch(query)
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleCategory(next: string) {
    setCategory(next)
    void loadProducts(submittedQuery, next)
  }

  function resetFilters() {
    setQuery('')
    setSubmittedQuery('')
    setCategory('All products')
    setStoreFilter('All stores')
    setSortBy('saving')
    setBudget(0)
    setSavedOnly(false)
    void loadProducts('', 'All products')
  }

  function toggleSavedView() {
    if (savedOnly) { setSavedOnly(false); return }
    resetFilters()
    setSavedOnly(true)
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="PriceWise home">
          <span className="brand-icon"><ArrowDownUp size={20} /></span>
          <span>pricewise<span className="brand-period">.</span></span>
        </a>
        <nav className="nav-links">
          <a href="#results">Explore</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="top-note"><span className="live-dot" /> Electronics price comparison</div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-orb orb-a" /><div className="hero-orb orb-b" />
          <div className="hero-inner">
            <div className="eyebrow"><span className="spark">✦</span> SMARTER SHOPPING STARTS HERE</div>
            <h1>Find the best price.<br /><span>Skip the extra spend.</span></h1>
            <p className="hero-description">Compare electronics across stores in one place. Find the right product, at the right price, without the endless tabs.</p>
            <form className="search-form" onSubmit={handleSearch}>
              <Search size={21} className="search-symbol" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search phones, laptops, headphones..." aria-label="Search products" />
              {query && <button type="button" className="clear-query" onClick={() => { if (submittedQuery) runSearch(''); else setQuery('') }} aria-label="Clear search"><X size={17} /></button>}
              <button className="search-button" type="submit">Search <ArrowRight size={17} /></button>
            </form>
            <div className="quick-searches"><span>Try:</span>{['iPhone', 'gaming laptop', 'headphones'].map(term => <button key={term} onClick={() => { runSearch(term); document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }) }}>{term}</button>)}</div>
          </div>
        </section>

        <section className="benefits">
          <div><ShieldCheck size={19} /><span>Compare store offers</span></div>
          <div><ArrowDownUp size={19} /><span>Find the lowest listed price</span></div>
          <div><CheckCircle2 size={19} /><span>Compare the same product</span></div>
        </section>

        <section className="results-section" id="results">
          <div className="section-top">
            <div><div className="eyebrow blue-eyebrow">THE GOOD FINDS</div><h2>Explore electronics</h2><p>Compare listed offers across retailers.</p></div>
            <button className="reset-button" onClick={resetFilters}><RefreshCw size={15} /> Reset filters</button>
          </div>

          <div className="catalog-controls">
            <div className="filter-row">
            {categories.map(({ label, icon: Icon }) => (
              <button key={label} className={`filter-chip ${category === label ? 'active' : ''}`} onClick={() => handleCategory(label)}>
                <Icon size={16} />{label}
              </button>
            ))}
              <button className={`filter-chip ${savedOnly ? 'active' : ''}`} aria-pressed={savedOnly} onClick={toggleSavedView}><Heart size={16} />Saved ({saved.length})</button>
            </div>
            <div className="select-controls">
              <label>Store <select value={storeFilter} onChange={e => setStoreFilter(e.target.value)}><option>All stores</option><option>Amazon</option><option>Flipkart</option><option>Croma</option><option>Reliance Digital</option></select></label>
              <label>Budget <select value={budget} onChange={e => setBudget(Number(e.target.value))}><option value={0}>Any price</option><option value={30000}>Up to ₹30,000</option><option value={60000}>Up to ₹60,000</option><option value={90000}>Up to ₹90,000</option><option value={120000}>Up to ₹1,20,000</option></select></label>
              <label>Sort by <select value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="saving">Biggest saving</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name: A to Z</option></select></label>
            </div>
          </div>
          <div className="catalog-summary">Showing <strong>{visibleProducts.length}</strong> {visibleProducts.length === 1 ? 'product' : 'products'} · Sample retailer listings</div>

          {loading && <div className="state-panel"><RefreshCw className="spin" size={23} /><strong>Loading products...</strong></div>}
          {!loading && error && <div className="state-panel error-panel"><AlertCircle size={24} /><strong>Backend connection error</strong><p>{error}</p><button className="small-action" onClick={() => void loadProducts(submittedQuery, category)}>Try again</button></div>}
          {!loading && !error && visibleProducts.length === 0 && <div className="state-panel"><Search size={26} /><strong>No products found</strong><p>Try a different search or clear the filters.</p><button className="small-action" onClick={resetFilters}>Show all products</button></div>}

          {!loading && !error && visibleProducts.length > 0 && (
            <div className="product-grid">
              {visibleProducts.map(product => {
                const best = offersFor(product, storeFilter)[0]
                const isSaved = saved.includes(product.id)
                const isCompared = compare.some(p => p.id === product.id)
                return (
                  <article className="product-card" key={product.id}>
                    <div className="product-picture">
                      <img src={product.image_url || "/product-placeholder.svg"} alt={product.name} loading="lazy" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/product-placeholder.svg" }} />
                      <span className="offer-count">{product.offers.length} offers</span>
                      <button className={`save-button ${isSaved ? 'active' : ''}`} aria-pressed={isSaved} aria-label={`Save ${product.name}`} onClick={() => toggleSaved(product.id)}><Heart size={16} fill={isSaved ? 'currentColor' : 'none'} /></button>
                    </div>
                    <div className="product-content">
                      <span className="product-category">{product.brand} · {product.category}</span>
                      <h3>{product.name}</h3><p className="product-description">{product.description}</p>
                      <div className="price-highlight">
                        <div><small>LOWEST LISTED TOTAL</small><strong>{best ? money(best.price + best.delivery) : 'Unavailable'}</strong></div>
                        {best && <span className="best-store">{best.store}</span>}
                      </div>
                      <p className="saving-line">{storeFilter === 'All stores' && saving(product) > 0 ? `Save up to ${money(saving(product))} by picking the right store` : ''}</p>
                      <label className="compare-check"><input type="checkbox" checked={isCompared} disabled={!isCompared && compare.length >= 3} onChange={() => toggleCompare(product)} /> Add to side-by-side</label>
                      <button className="compare-button" onClick={() => setSelected(product)}>Compare offers <ArrowRight size={16} /></button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
          <p className="data-note">Demo catalogue · Prices, stock status and retailer offers are illustrative, not live retailer data.</p>
        </section>

        <section className="how-section" id="how-it-works">
          <div><div className="eyebrow blue-eyebrow">SIMPLE BY DESIGN</div><h2>Make a smarter<br />buying decision.</h2><p>Search once, compare available offers, and see which listed store has the lowest total price.</p></div>
          <div className="how-steps">
            <div><span>01</span><section><Search size={19}/><h3>Search a product</h3><p>Find the phone, laptop or gadget you want.</p></section></div>
            <div><span>02</span><section><ArrowDownUp size={19}/><h3>Compare offers</h3><p>Review store prices and delivery costs.</p></section></div>
            <div><span>03</span><section><CheckCircle2 size={19}/><h3>Choose confidently</h3><p>Pick the offer with the lowest listed total.</p></section></div>
          </div>
        </section>
      </main>

      <footer className="footer"><a className="brand" href="#"><span className="brand-icon"><ArrowDownUp size={18}/></span><span>pricewise<span className="brand-period">.</span></span></a><span>Compare smarter. Shop happier.</span><span>© 2026 PriceWise</span></footer>

      {compare.length > 0 && (
        <div className="compare-tray" role="region" aria-label="Side-by-side selection">
          <span><strong>{compare.length}/3 selected</strong> {compare.map(p => p.name).join(' · ')}</span>
          <button className="tray-clear" onClick={() => setCompare([])}>Clear</button>
          <button className="small-action" disabled={compare.length < 2} onClick={() => setComparing(true)}>{compare.length < 2 ? 'Pick one more' : 'Compare side by side'}</button>
        </div>
      )}

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="modal-top"><div><div className="eyebrow blue-eyebrow">OFFER COMPARISON</div><h2 id="modal-title">{selected.name}</h2><p>{selected.description}</p></div></div>
          <div className="offer-table">
            {[...selected.offers].sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || total(a) - total(b)).map(offer => {
              const cheapest = bestTotal(selected)
              const lowest = offer.in_stock && total(offer) === cheapest
              return (
                <div className={`offer-row ${lowest ? 'lowest' : ''}`} key={offer.id}>
                  <div className="store-cell"><span className={`store-mark store-${offer.store.toLowerCase().replace(/[^a-z]/g,'')}`} /> <strong>{offer.store}</strong>{lowest && <span className="lowest-label">LOWEST</span>}</div>
                  <div className="offer-total"><strong>{money(total(offer))}</strong><small>{offer.delivery === 0 ? 'Free delivery' : `Includes ${money(offer.delivery)} delivery`}{offer.in_stock && !lowest ? ` · ${money(total(offer) - cheapest)} more` : ''}</small></div>
                  <span className={`stock-label ${offer.in_stock ? 'in-stock' : 'out-stock'}`}>{offer.in_stock ? 'In stock' : 'Out of stock'}</span>
                  {offer.product_url?.startsWith('https://') && <a className="store-link" href={offer.product_url} target="_blank" rel="noopener noreferrer">View <ExternalLink size={12} /></a>}
                </div>
              )
            })}
          </div>
          <p className="modal-disclaimer">Demo data only. Prices and stock status are illustrative. Live retailer feeds and verified product links require retailer API access.</p>
        </Modal>
      )}

      {comparing && (
        <Modal wide onClose={() => setComparing(false)}>
          <div className="modal-top"><div><div className="eyebrow blue-eyebrow">SIDE BY SIDE</div><h2 id="modal-title">Compare products</h2></div></div>
          <div className="side-scroll">
            <table className="side-table">
              <thead><tr><td />{compare.map(p => <th key={p.id}>{p.name}</th>)}</tr></thead>
              <tbody>
                <tr><th>Brand</th>{compare.map(p => <td key={p.id}>{p.brand}</td>)}</tr>
                <tr><th>Details</th>{compare.map(p => <td key={p.id}>{p.description}</td>)}</tr>
                <tr><th>Lowest total</th>{compare.map(p => <td key={p.id}><strong>{offersFor(p)[0] ? money(bestTotal(p)) : 'Unavailable'}</strong> {offersFor(p)[0]?.store}</td>)}</tr>
                {[...new Set(compare.flatMap(p => p.offers.map(o => o.store)))].sort().map(store => (
                  <tr key={store}><th>{store}</th>{compare.map(p => <td key={p.id}>{offersFor(p, store)[0] ? money(bestTotal(p, store)) : '—'}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="modal-disclaimer">Demo data only. Prices are illustrative.</p>
        </Modal>
      )}
    </div>
  )
}
export default App
