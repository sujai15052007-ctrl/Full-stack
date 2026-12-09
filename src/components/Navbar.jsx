import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const navigation = [
  { label: 'Shop', to: '/products' },
  { label: 'Home', to: '/' },
  { label: 'Accessories', to: '/products' },
  { label: 'Wellness', to: '/service' },
  { label: 'About Us', to: '/about' },
]

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()

  const handleSearch = (event) => {
    event.preventDefault()
    const query = searchTerm.trim()
    navigate(query ? `/products?q=${encodeURIComponent(query)}` : '/products')
    setSearchOpen(false)
  }

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="site-header">
      <div className="announcement-bar">
        <span>Complimentary shipping on orders over $100</span>
        <span className="announcement-note">Thoughtful things for everyday living</span>
      </div>
      <div className="nav-shell">
        <nav className="site-nav" aria-label="Main navigation">
          <Link className="site-name" to="/" aria-label="Morrow home" onClick={closeMenu}>
            morrow<span className="site-name-period">.</span>
          </Link>

          <div className={`nav-links${menuOpen ? ' is-open' : ''}`}>
            {navigation.map(({ label, to }) => (
              <Link key={label} to={to} onClick={closeMenu}>{label}</Link>
            ))}
          </div>

          <div className="nav-actions">
            <button
              className="icon-button"
              type="button"
              aria-label={searchOpen ? 'Close search' : 'Open search'}
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen((open) => !open)
                setBagOpen(false)
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.2 4.2" />
              </svg>
            </button>
            <Link className="icon-button" to="/register" aria-label="Your account">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.3" />
                <path d="M5.2 20c.4-3.5 3.2-5.7 6.8-5.7s6.4 2.2 6.8 5.7" />
              </svg>
            </Link>
            <button
              className="icon-button bag-button"
              type="button"
              aria-label="Shopping bag"
              aria-expanded={bagOpen}
              onClick={() => {
                setBagOpen((open) => !open)
                setSearchOpen(false)
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5.5 8.5h13l1 12h-15l1-12Z" />
                <path d="M9 9V6.8a3 3 0 0 1 6 0V9" />
              </svg>
            </button>
            <button
              className="menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span />
              <span />
            </button>
          </div>
        </nav>

        {searchOpen && (
          <form className="header-search" role="search" onSubmit={handleSearch}>
            <label className="visually-hidden" htmlFor="site-search">Search the collection</label>
            <input
              autoFocus
              id="site-search"
              type="search"
              placeholder="What are you looking for?"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        )}

        {bagOpen && (
          <aside className="bag-popover" aria-label="Shopping bag">
            <p className="eyebrow">Your bag</p>
            <p>Your next favorite thing is waiting to be found.</p>
            <Link className="text-link" to="/products" onClick={() => setBagOpen(false)}>
              Explore the collection <span aria-hidden="true">↗</span>
            </Link>
          </aside>
        )}
      </div>
    </header>
  )
}

export default Navbar
