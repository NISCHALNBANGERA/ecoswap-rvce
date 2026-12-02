import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Handshake, MapPin, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getProductById } from '../services/productService';
import { placeOrderTransaction } from '../services/orderService';
import {
  CAMPUS_PICKUP_LOCATIONS,
  PRODUCT_STATUS,
  formatPrice,
  isValidPhone,
} from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function BuyConfirmationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [pickupLocation, setPickupLocation] = useState(CAMPUS_PICKUP_LOCATIONS[0]);
  const [customSpot, setCustomSpot] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (userProfile) {
      setBuyerName((prev) => prev || userProfile.name || '');
      setBuyerPhone((prev) => prev || userProfile.phone || '');
    }
  }, [userProfile]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await getProductById(id);
        if (active) setProduct(data);
      } catch (err) {
        if (active) setError(err.message || 'Unable to verify product availability.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Checking real-time product availability..." />;

  if (!product) {
    return (
      <div className="section-sm">
        <div className="container">
          <EmptyState
            title="Product Not Found"
            description="This product listing could not be found."
            action={<Link to="/marketplace" className="btn btn-primary">Browse Marketplace</Link>}
          />
        </div>
      </div>
    );
  }

  const isOwner = currentUser?.uid === product.sellerId;
  const isAvailable = product.status === PRODUCT_STATUS.AVAILABLE;

  if (isOwner || !isAvailable) {
    return (
      <div className="section-sm">
        <div className="container">
          <EmptyState
            icon={ShieldAlert}
            title={isOwner ? 'This is your own listing' : 'Product No Longer Available'}
            description={
              isOwner
                ? 'You cannot place a buy request on a product you listed.'
                : `This item is currently ${product.status} and cannot be ordered right now.`
            }
            action={<Link to="/marketplace" className="btn btn-primary">Browse Available Products</Link>}
          />
        </div>
      </div>
    );
  }

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (buyerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(buyerPhone)) {
      setError('Please enter a valid 10-digit contact number so the seller can coordinate pickup.');
      return;
    }
    const finalPickup =
      pickupLocation === 'Other' ? customSpot.trim() : pickupLocation;
    if (finalPickup.length < 3) {
      setError('Please specify a valid campus pickup location.');
      return;
    }

    setSubmitting(true);
    try {
      await placeOrderTransaction({
        productId: product.id,
        buyerId: currentUser.uid,
        buyerName: buyerName.trim(),
        buyerEmail: currentUser.email,
        buyerPhone: buyerPhone.trim(),
        pickupLocation: finalPickup,
      });

      toast.success('Order confirmed! Product is now reserved for you. Seller has been notified.');
      navigate('/buyer-dashboard');
    } catch (err) {
      setError(err.message || 'Could not place order. Please try again.');
      toast.error(err.message || 'Order failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-sm">
      <div className="container" style={{ maxWidth: 880 }}>
        <Link to={`/product/${product.id}`} className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }}>
          <ArrowLeft size={16} /> Back to Product
        </Link>

        <h1 className="section-title" style={{ marginBottom: '0.35rem' }}>Confirm Your Campus Order</h1>
        <p className="section-subtitle" style={{ marginBottom: '1.5rem' }}>
          Review product and seller details, then confirm your campus pickup request.
        </p>

        <div className="detail-grid" style={{ gridTemplateColumns: '0.9fr 1.1fr' }}>
          {/* Order Summary */}
          <div className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Product & Seller Summary</h3>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
              <img
                src={product.imageUrls?.[0] || 'https://placehold.co/200x150/eef6f0/15803d?text=EcoSwap'}
                alt={product.name}
                style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{product.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {product.category} • {product.condition}
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--primary-dark)', marginTop: '0.25rem' }}>
                  {formatPrice(product.price)}
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.9rem', fontSize: '0.88rem', display: 'grid', gap: '0.4rem' }}>
              <div>Seller: <strong>{product.sellerName}</strong></div>
              {product.sellerPhone && <div>Seller Contact: <strong>{product.sellerPhone}</strong></div>}
              {product.sellerEmail && <div>Seller Email: <strong>{product.sellerEmail}</strong></div>}
            </div>

            <div className="alert alert-info" style={{ marginTop: '1rem', marginBottom: 0, fontSize: '0.82rem' }}>
              <Handshake size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>No Online Payment:</strong> EcoSwap RVCE never collects money or handles shipping. Pay the seller directly in person when you inspect and pick up the item on campus.
              </div>
            </div>
          </div>

          {/* Buyer Pickup Form */}
          <div className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Your Contact & Pickup Details</h3>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleConfirmOrder}>
              <div className="form-group">
                <label className="form-label" htmlFor="buyer-name">Your Full Name</label>
                <input
                  id="buyer-name"
                  type="text"
                  className="form-control"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="buyer-phone">Contact Phone Number</label>
                <input
                  id="buyer-phone"
                  type="tel"
                  className="form-control"
                  placeholder="10-digit mobile / WhatsApp number"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="pickup-location">
                  <MapPin size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> Preferred RVCE Campus Pickup Location
                </label>
                <select
                  id="pickup-location"
                  className="form-control"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                >
                  {CAMPUS_PICKUP_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                  <option value="Other">Other RVCE Campus Spot</option>
                </select>
              </div>

              {pickupLocation === 'Other' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="custom-spot">Specify Campus Location</label>
                  <input
                    id="custom-spot"
                    type="text"
                    className="form-control"
                    placeholder="e.g., Aerospace Block Ground Floor"
                    value={customSpot}
                    onChange={(e) => setCustomSpot(e.target.value)}
                    required
                  />
                </div>
              )}

              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.1rem' }}>
                Confirming reserves this product immediately and hides it from other buyers while the seller reviews your request.
              </p>

              <button
                type="submit"
                className="btn btn-primary btn-lg btn-block"
                disabled={submitting}
              >
                <CheckCircle2 size={18} />
                {submitting ? 'Reserving Product...' : 'Confirm Order & Reserve Item'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
