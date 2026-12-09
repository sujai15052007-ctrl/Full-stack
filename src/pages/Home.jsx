import { Link } from 'react-router-dom'

const collections = [
  {
    name: 'The living edit',
    detail: 'Pieces to settle into',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85',
    className: 'collection-card--living',
  },
  {
    name: 'Small comforts',
    detail: 'Everyday, made special',
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85',
    className: 'collection-card--comforts',
  },
  {
    name: 'Room to unwind',
    detail: 'A slower kind of ritual',
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=85',
    className: 'collection-card--unwind',
  },
]

const Home = () => {
  return (
    <main className="home-page">
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">A home, more considered</p>
          <h1 id="hero-title">Make room for <em>the good things.</em></h1>
          <p className="hero-description">
            Thoughtful objects, honest materials, and little rituals that make an everyday feel like yours.
          </p>
          <Link className="button button-dark" to="/products">
            Discover the collection <span aria-hidden="true">↗</span>
          </Link>
          <div className="hero-note">
            <span className="hero-note-line" />
            <span>Designed for living, not just looking</span>
          </div>
        </div>
        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=90"
            alt="Warm, sunlit living room with natural textures and considered furnishings"
            fetchPriority="high"
          />
          <div className="hero-image-caption">
            <span>Quiet forms. Natural textures.</span>
            <span>01 / 03</span>
          </div>
          <span className="hero-image-stamp" aria-hidden="true">M</span>
        </div>
      </section>

      <div className="promise-strip" aria-label="Our promises">
        <span>Made to be lived with</span>
        <span aria-hidden="true">✳</span>
        <span>Considered by nature</span>
        <span aria-hidden="true">✳</span>
        <span>Always a little more human</span>
      </div>

      <section className="collection-section section-wrap" aria-labelledby="collection-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Find your feeling</p>
            <h2 id="collection-title">A little more <em>at home.</em></h2>
          </div>
          <Link className="text-link section-all-link" to="/products">
            Shop all pieces <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="collection-grid">
          {collections.map((collection, index) => (
            <Link
              className={`collection-card ${collection.className}`}
              to="/products"
              key={collection.name}
            >
              <img src={collection.image} alt="" loading="lazy" />
              <span className="collection-index">0{index + 1}</span>
              <span className="collection-card-copy">
                <span>{collection.detail}</span>
                <strong>{collection.name}</strong>
              </span>
              <span className="collection-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="story-section" aria-labelledby="story-title">
        <div className="story-image">
          <img
            src="https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1500&q=85"
            alt="Soft neutral interior with carefully chosen furniture and natural light"
            loading="lazy"
          />
          <span className="story-image-note">A softer kind of everyday</span>
        </div>
        <div className="story-copy">
          <p className="eyebrow">The Morrow point of view</p>
          <h2 id="story-title">Less, but with <em>more meaning.</em></h2>
          <p>
            We believe the things around us should earn their place. So we look for lasting materials,
            thoughtful details, and beauty that feels better with time.
          </p>
          <Link className="text-link" to="/about">
            Get to know us <span aria-hidden="true">↗</span>
          </Link>
          <span className="story-monogram" aria-hidden="true">m.</span>
        </div>
      </section>

      <section className="closing-section">
        <p className="eyebrow">A note from Morrow</p>
        <h2>Make the everyday <em>feel like something.</em></h2>
        <Link className="button button-light" to="/products">
          Find your next favorite <span aria-hidden="true">↗</span>
        </Link>
        <span className="closing-sun" aria-hidden="true">✳</span>
      </section>
    </main>
  )
}

export default Home
