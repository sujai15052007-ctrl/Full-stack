import { Link, Route, Routes } from 'react-router-dom'
import './App.css'
import About from './pages/About'
import Home from './pages/Home'
import ProductDetails from './pages/ProductDetails'
import Products from './pages/Products'
import Service from './pages/Service'
import Register from './hooks/Register'
import Navbar from './components/Navbar'

const App = () => {
  return (
    <div className="app">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/service" element={<Service />} />
        <Route path="/register" element={<main className="simple-page"><Register /></main>} />
        <Route path="*" element={<main><h1>Page not found</h1><Link to="/">Back to home</Link></main>} />
      </Routes>
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Link className="footer-logo" to="/">morrow<span>.</span></Link>
            <p>A softer place to land.<br />Thoughtful things for everyday living.</p>
          </div>
          <div className="footer-column">
            <p className="eyebrow">Explore</p>
            <Link to="/products">Shop all</Link>
            <Link to="/service">Wellness</Link>
            <Link to="/about">Our story</Link>
          </div>
          <div className="footer-column">
            <p className="eyebrow">Say hello</p>
            <Link to="/register">Your account</Link>
            <Link to="/products">Find your next favorite</Link>
            <Link to="/service">Customer care</Link>
          </div>
          <div className="footer-signoff">
            <span aria-hidden="true">✳</span>
            <p>Take the slow way home.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Morrow. Made for living.</span>
          <Link to="/">Back to the beginning ↑</Link>
        </div>
      </footer>
    </div>
  )
}

export default App

