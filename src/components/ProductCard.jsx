import { Link } from 'react-router-dom';
import { ArrowLeftRight, Calendar, Eye, ShoppingBag, User } from 'lucide-react';
import { formatDate, formatPrice } from '../utils/constants';

export default function ProductCard({ product, currentUserId }) {
  const isOwner = currentUserId && product.sellerId === currentUserId;
  const coverImage =
    product.imageUrls?.[0] ||
    'https://placehold.co/600x450/eef6f0/15803d?text=EcoSwap+RVCE';

  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`} className="product-img-wrap">
        <img
          src={coverImage}
          alt={product.name}
          className="product-img"
          loading="lazy"
        />
        <span className="product-condition-badge">{product.condition}</span>
        {product.isFeatured && (
          <span className="product-featured-badge">Featured</span>
        )}
      </Link>

      <div className="product-body">
        <span className="product-category">{product.category}</span>
        <Link to={`/product/${product.id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>
        <div className="product-price">{formatPrice(product.price)}</div>

        {product.allowBarter && product.swapWantedItem && (
          <div
            className="badge badge-blue"
            style={{
              alignSelf: 'flex-start',
              marginBottom: '0.6rem',
              borderRadius: 'var(--radius-sm)',
              whiteSpace: 'normal',
              lineHeight: 1.35,
            }}
          >
            <ArrowLeftRight size={13} style={{ flexShrink: 0 }} />
            <span>
              Swap: {product.swapWantedItem}
              {Number(product.swapBalanceAmount) > 0
                ? ` + ${formatPrice(product.swapBalanceAmount)}`
                : ''}
            </span>
          </div>
        )}

        <div className="product-meta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <User size={13} />
            {product.sellerName || 'RVCE Student'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Calendar size={13} />
            {formatDate(product.createdAt)}
          </span>
        </div>

        <div className="product-actions">
          <Link to={`/product/${product.id}`} className="btn btn-outline btn-sm">
            <Eye size={15} />
            View Details
          </Link>
          {isOwner ? (
            <Link to="/seller-dashboard" className="btn btn-secondary btn-sm">
              Manage
            </Link>
          ) : (
            <Link to={`/buy/${product.id}`} className="btn btn-primary btn-sm">
              <ShoppingBag size={15} />
              {product.allowBarter ? 'Buy / Swap' : 'Buy Now'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
