import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Cpu,
  Globe2,
  Handshake,
  Laptop,
  Leaf,
  Lock,
  Package,
  PencilRuler,
  PlusCircle,
  Recycle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tv,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { getAvailableProducts, getPlatformStats } from '../services/productService';
import { CATEGORIES, formatPrice } from '../utils/constants';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Eco3DBackground from '../components/Eco3DBackground';

const CATEGORY_ICONS = {
  'Electronics and Gadgets': Tv,
  'Electronic Components': Cpu,
  'Engineering Books': BookOpen,
  Calculators: Calculator,
  'Laptops and Accessories': Laptop,
  'Mobile Accessories': Smartphone,
  Stationery: PencilRuler,
  'Other Items': Package,
};

export default function HomePage() {
  const { currentUser, isVerifiedRVCE } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({ totalListings: 0, totalSold: 0, totalReusedValue: 0 });
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      if (!isSupabaseConfigured) return;

      const platformStats = await getPlatformStats();
      if (active) setStats(platformStats);

      if (!isVerifiedRVCE) {
        setProducts([]);
        return;
      }

      setLoadingProducts(true);
      setFetchError('');
      try {
        const items = await getAvailableProducts();
        if (active) setProducts(items);
      } catch (err) {
        if (active) setFetchError(err.message || 'Unable to load listings right now.');
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, [isVerifiedRVCE]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
  };

  const recentProducts = products.slice(0, 4);
  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 4);
  const displayFeatured =
    featuredProducts.length > 0 ? featuredProducts : products.slice(0, 4);

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <Eco3DBackground />
        <div className="container hero-grid">
          <div>
            <div className="hero-pill">
              <Leaf size={15} />
              RVCE Campus Sustainability Initiative • Non-Profit
            </div>
            <h1 className="hero-title">
              Give Products a <span>Second Life</span> at RVCE.
            </h1>
            <p className="hero-desc">
              <strong>Reuse. Resell. Reduce E-Waste.</strong> EcoSwap RVCE connects verified RV College of Engineering students directly to buy and sell pre-owned gadgets, electronic components, textbooks, calculators, and campus essentials — with zero commission.
            </p>

            <form
              onSubmit={handleHeroSearch}
              style={{
                display: 'flex',
                gap: '0.5rem',
                maxWidth: 520,
                marginBottom: '1.25rem',
              }}
            >
              <div style={{ position: 'relative', flex: 1 }}>
                <Search
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '0.9rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="search"
                  className="form-control"
                  style={{ paddingLeft: '2.5rem', height: 48, borderRadius: 'var(--radius-md)' }}
                  placeholder="Search Arduino, Casio fx-991EX, textbooks..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ height: 48 }}>
                Search
              </button>
            </form>

            <div className="hero-actions">
              <Link to="/marketplace" className="btn btn-primary btn-lg">
                <ShoppingBag size={19} />
                Buy Now
              </Link>
              <Link to="/sell" className="btn btn-secondary btn-lg">
                <PlusCircle size={19} />
                Start Selling
              </Link>
            </div>

            <div className="hero-trust">
              <span className="hero-trust-item">
                <ShieldCheck size={16} color="var(--primary)" />
                @rvce.edu.in Verified Only
              </span>
              <span className="hero-trust-item">
                <Handshake size={16} color="var(--primary)" />
                Direct Campus Pickup
              </span>
              <span className="hero-trust-item">
                <Recycle size={16} color="var(--primary)" />
                Zero Middleman Fees
              </span>
            </div>
          </div>

          <div className="hero-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <span className="badge badge-green">Live Platform Impact</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Real-time Firestore Data
              </span>
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.35rem' }}>
              Circular Economy on Campus
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 0 }}>
              Every reused calculator, microcontroller kit, or textbook prevents premature e-waste and saves students money.
            </p>

            <div className="hero-stat-grid">
              <div className="hero-stat-box">
                <div className="hero-stat-value">{stats.totalListings}</div>
                <div className="hero-stat-label">Products Listed</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-value">{stats.totalSold}</div>
                <div className="hero-stat-label">Items Reused (Sold)</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-value">{formatPrice(stats.totalReusedValue)}</div>
                <div className="hero-stat-label">Student Value Circulated</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-value">0%</div>
                <div className="hero-stat-label">Platform Commission</div>
              </div>
            </div>
            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.85rem', marginBottom: 0 }}>
              * Calculated directly from actual Firestore product listings and completed campus orders.
            </p>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Explore Categories</h2>
              <p className="section-subtitle">
                Find semester essentials, lab hardware, and electronics from fellow RVCE students.
              </p>
            </div>
            <Link to="/marketplace" className="btn btn-outline btn-sm">
              View All Categories <ArrowRight size={15} />
            </Link>
          </div>

          <div className="category-grid">
            {CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id] || Package;
              return (
                <Link
                  key={cat.id}
                  to={`/marketplace?category=${encodeURIComponent(cat.id)}`}
                  className="category-card"
                >
                  <div className="category-icon">
                    <Icon size={22} />
                  </div>
                  <div className="category-name">{cat.label}</div>
                  <p className="category-desc">{cat.description}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dynamic Firestore Marketplace Listings */}
      <section className="section" style={{ background: '#ffffff', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container">
          {!isVerifiedRVCE ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', background: 'linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)' }}>
              <div className="empty-icon">
                <Lock size={28} />
              </div>
              <h2 style={{ marginBottom: '0.5rem' }}>RVCE Student Verification Required</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto 1.35rem' }}>
                To protect campus privacy and ensure every buyer and seller is a genuine RV College of Engineering student, live marketplace listings are exclusively accessible after signing in with your verified <strong>@rvce.edu.in</strong> email.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {currentUser ? (
                  <Link to="/verify-email" className="btn btn-primary">
                    Verify Your @rvce.edu.in Email
                  </Link>
                ) : (
                  <>
                    <Link to="/login" className="btn btn-primary">
                      Sign In with @rvce.edu.in
                    </Link>
                    <Link to="/register" className="btn btn-secondary">
                      Create Student Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="section-header">
                <div>
                  <h2 className="section-title">Recently Listed Products</h2>
                  <p className="section-subtitle">
                    Fresh pre-owned items listed by verified RVCE students.
                  </p>
                </div>
                <Link to="/marketplace" className="btn btn-outline btn-sm">
                  Browse All <ArrowRight size={15} />
                </Link>
              </div>

              {loadingProducts ? (
                <LoadingSpinner label="Fetching latest campus listings..." />
              ) : fetchError ? (
                <div className="alert alert-error">{fetchError}</div>
              ) : recentProducts.length === 0 ? (
                <EmptyState
                  title="No products listed yet"
                  description="Be the first RVCE student to give an unused gadget, calculator, or textbook a second life!"
                  action={
                    <Link to="/sell" className="btn btn-primary">
                      <PlusCircle size={16} /> List First Product
                    </Link>
                  }
                />
              ) : (
                <>
                  <div className="products-grid">
                    {recentProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        currentUserId={currentUser?.uid}
                      />
                    ))}
                  </div>

                  {/* Featured Products */}
                  <div style={{ marginTop: '3.5rem' }}>
                    <div className="section-header">
                      <div>
                        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Sparkles size={22} color="var(--primary)" />
                          Featured Products
                        </h2>
                        <p className="section-subtitle">
                          Highlighted student listings ready for direct campus pickup.
                        </p>
                      </div>
                      <Link to="/marketplace" className="btn btn-outline btn-sm">
                        Explore Marketplace <ArrowRight size={15} />
                      </Link>
                    </div>

                    <div className="products-grid">
                      {displayFeatured.map((product) => (
                        <ProductCard
                          key={`feat-${product.id}`}
                          product={product}
                          currentUserId={currentUser?.uid}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">How EcoSwap RVCE Works</h2>
              <p className="section-subtitle">
                Simple, transparent, peer-to-peer campus exchange with zero middlemen.
              </p>
            </div>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3>Verify @rvce.edu.in</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Sign up with your official RVCE email address and complete email verification to unlock the student-only marketplace.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">2</div>
              <h3>List or Discover</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Upload photos and details of unused electronics or books, or search and filter available items by category and price.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">3</div>
              <h3>Reserve & Pick Location</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Click Buy Now to reserve the item immediately and choose a safe RVCE campus pickup spot like Mingos or Main Canteen.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">4</div>
              <h3>Meet & Pay Directly</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Inspect the product in person on campus, pay the seller directly via cash or UPI, and help reduce campus e-waste.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sustainability & E-Waste Awareness */}
      <section className="section-sm">
        <div className="container">
          <div className="sustainability-section">
            <div className="sustainability-grid">
              <div>
                <span className="badge badge-green" style={{ marginBottom: '0.9rem' }}>
                  <Recycle size={14} /> Campus E-Waste & Sustainability Mission
                </span>
                <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: '1rem' }}>
                  Reuse. Resell. Reduce E-Waste.
                </h2>
                <p style={{ color: '#d1fae5', fontSize: '0.98rem', lineHeight: 1.7 }}>
                  Every semester, functional Arduino boards, scientific calculators, lab kits, and reference books end up idle in hostel drawers or discarded as electronic waste. EcoSwap RVCE keeps valuable engineering resources circulating within our college community.
                </p>
                <div style={{ display: 'grid', gap: '0.65rem', marginTop: '1.25rem' }}>
                  {[
                    'Reusing functional electronics instead of discarding them early',
                    'Reducing unnecessary new purchases across semester cohorts',
                    'Extending product lifespans through trusted peer handoffs',
                    'Encouraging responsible consumption among engineering students',
                    'Building a collaborative, sustainable RVCE campus community',
                  ].map((point) => (
                    <div key={point} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#ecfdf5', fontSize: '0.92rem' }}>
                      <CheckCircle2 size={18} color="#4ade80" style={{ flexShrink: 0 }} />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.1)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', border: '1px solid rgba(255, 255, 255, 0.18)' }}>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>
                  Transparent Platform Metrics
                </h3>
                <p style={{ fontSize: '0.84rem', color: '#bbf7d0', marginBottom: '1.25rem' }}>
                  We never display fabricated environmental numbers. Every figure below is computed directly from live Firestore database records.
                </p>
                <div style={{ display: 'grid', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-md)' }}>
                    <span>Total Campus Listings Created</span>
                    <strong>{stats.totalListings}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-md)' }}>
                    <span>Completed Reuse Transactions</span>
                    <strong>{stats.totalSold}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-md)' }}>
                    <span>Total Value Reused by Students</span>
                    <strong>{formatPrice(stats.totalReusedValue)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* UN SDG Contribution Section */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Globe2 size={24} color="var(--primary)" />
                UN Sustainable Development Goals Alignment
              </h2>
              <p className="section-subtitle">
                How EcoSwap RVCE directly contributes to global sustainability targets at the campus level.
              </p>
            </div>
          </div>

          <div className="sdg-grid">
            <div className="sdg-card">
              <div className="sdg-code">SDG 12</div>
              <h3 style={{ fontSize: '1.1rem' }}>Responsible Consumption and Production</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Reduces electronic waste generation and encourages circular reuse of gadgets, lab components, and academic supplies among students.
              </p>
            </div>
            <div className="sdg-card">
              <div className="sdg-code">SDG 9</div>
              <h3 style={{ fontSize: '1.1rem' }}>Industry, Innovation and Infrastructure</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Makes microcontrollers, sensors, calculators, and engineering hardware affordable and accessible for student innovation and academic projects.
              </p>
            </div>
            <div className="sdg-card">
              <div className="sdg-code">SDG 11</div>
              <h3 style={{ fontSize: '1.1rem' }}>Sustainable Cities and Communities</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Fosters a hyper-local, low-emission campus exchange community at RVCE where handoffs happen on foot with zero shipping packaging.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
