import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, PlusCircle, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAvailableProducts } from '../services/productService';
import { CATEGORIES, CONDITIONS } from '../utils/constants';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ListingAlertsPanel from '../components/ListingAlertsPanel';

export default function MarketplacePage() {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedCondition, setSelectedCondition] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [barterOnly, setBarterOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    setSearchTerm(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || 'All');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const items = await getAvailableProducts();
        if (active) setProducts(items);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load products.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const min = minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== '' ? Number(maxPrice) : null;

    const result = products.filter((item) => {
      if (q) {
        const matchName = item.name?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        const matchCat = item.category?.toLowerCase().includes(q);
        const matchSwap = item.swapWantedItem?.toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchCat && !matchSwap) return false;
      }
      if (barterOnly && !item.allowBarter) {
        return false;
      }
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedCondition !== 'All' && item.condition !== selectedCondition) {
        return false;
      }
      if (min !== null && !Number.isNaN(min) && Number(item.price) < min) {
        return false;
      }
      if (max !== null && !Number.isNaN(max) && Number(item.price) > max) {
        return false;
      }
      return true;
    });

    result.sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });

    return result;
  }, [products, searchTerm, selectedCategory, selectedCondition, minPrice, maxPrice, barterOnly, sortBy]);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('All');
    setSelectedCondition('All');
    setMinPrice('');
    setMaxPrice('');
    setBarterOnly(false);
    setSortBy('newest');
    setSearchParams({});
  };

  return (
    <div className="section-sm">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">RVCE Campus Marketplace</h1>
            <p className="section-subtitle">
              Browse available pre-owned gadgets, components, books, and calculators from RVCE students.
            </p>
          </div>
          <Link to="/sell" className="btn btn-primary">
            <PlusCircle size={17} />
            Sell a Product
          </Link>
        </div>

        <div className="marketplace-layout">
          {/* Filters Sidebar */}
          <aside className="filters-panel">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '1.05rem', margin: 0 }}>
                <Filter size={17} color="var(--primary)" /> Filters
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                <RotateCcw size={14} /> Reset
              </button>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-search">Search Product</label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  id="filter-search"
                  type="search"
                  className="form-control"
                  style={{ paddingLeft: '2.2rem' }}
                  placeholder="Name or keyword..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-category">Category</label>
              <select
                id="filter-category"
                className="form-control"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-condition">Condition</label>
              <select
                id="filter-condition"
                className="form-control"
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
              >
                <option value="All">Any Condition</option>
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>{cond}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Price Range (₹ INR)</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-sort">Sort By</label>
              <select
                id="filter-sort"
                className="form-control"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Newest Listings</option>
                <option value="price_asc">Price: Lowest to Highest</option>
                <option value="price_desc">Price: Highest to Lowest</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                id="filter-barter"
                type="checkbox"
                checked={barterOnly}
                onChange={(e) => setBarterOnly(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
              />
              <label htmlFor="filter-barter" style={{ fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer' }}>
                Barter / Swap Eligible Only
              </label>
            </div>
          </aside>

          {/* Results Grid */}
          <div>
            <div style={{ marginBottom: '1.25rem' }}>
              <ListingAlertsPanel
                suggestedKeyword={searchTerm}
                suggestedCategory={selectedCategory}
                compact
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Showing <strong>{filteredProducts.length}</strong> available item{filteredProducts.length === 1 ? '' : 's'}
              </span>
              <span className="badge badge-green">Direct Campus Pickup • Zero Middleman</span>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading available products..." />
            ) : error ? (
              <div className="alert alert-error">{error}</div>
            ) : filteredProducts.length === 0 ? (
              <EmptyState
                title="No matching products found"
                description="Try adjusting your search keywords, category, condition, or price range."
                action={
                  <button type="button" className="btn btn-outline" onClick={resetFilters}>
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currentUserId={currentUser?.uid}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
