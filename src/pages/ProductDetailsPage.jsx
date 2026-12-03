import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  Flag,
  Handshake,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Tag,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getProductById } from '../services/productService';
import { createReport } from '../services/reportService';
import {
  PRODUCT_STATUS,
  REPORT_REASONS,
  formatDate,
  formatPrice,
} from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await getProductById(id);
        if (active) {
          setProduct(data);
          setActiveImageIndex(0);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load product details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!product || !currentUser) return;

    const fullReason = reportNotes.trim()
      ? `${reportReason}: ${reportNotes.trim()}`
      : reportReason;

    setSubmittingReport(true);
    try {
      await createReport({
        reporterId: currentUser.uid,
        reporterEmail: currentUser.email,
        productId: product.id,
        productName: product.name,
        reason: fullReason,
      });
      toast.success('Listing reported to EcoSwap RVCE admins. Thank you for keeping campus safe.');
      setReportOpen(false);
      setReportNotes('');
    } catch (err) {
      toast.error(err.message || 'Could not submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading product details..." />;

  if (error || !product) {
    return (
      <div className="section-sm">
        <div className="container">
          <EmptyState
            title="Product Unavailable"
            description={error || 'This product may have been removed, reserved by another student, or marked as sold.'}
            action={
              <Link to="/marketplace" className="btn btn-primary">
                Back to Marketplace
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const images = product.imageUrls?.length
    ? product.imageUrls
    : ['https://placehold.co/800x600/eef6f0/15803d?text=EcoSwap+RVCE'];
  const isOwner = currentUser?.uid === product.sellerId;
  const isAvailable = product.status === PRODUCT_STATUS.AVAILABLE;

  return (
    <div className="section-sm">
      <div className="container">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: '1.25rem' }}
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="detail-grid">
          {/* Image Gallery */}
          <div>
            <div className="gallery-main">
              <img src={images[activeImageIndex]} alt={`${product.name} view ${activeImageIndex + 1}`} />
            </div>
            {images.length > 1 && (
              <div className="gallery-thumbs">
                {images.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    className={`gallery-thumb ${idx === activeImageIndex ? 'active' : ''}`}
                    onClick={() => setActiveImageIndex(idx)}
                  >
                    <img src={url} alt={`Thumbnail ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <span className="badge badge-green">
                <Tag size={13} /> {product.category}
              </span>
              <span
                className={`badge ${
                  product.status === PRODUCT_STATUS.AVAILABLE
                    ? 'badge-green'
                    : product.status === PRODUCT_STATUS.RESERVED
                      ? 'badge-amber'
                      : 'badge-slate'
                }`}
              >
                {product.status}
              </span>
            </div>

            <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{product.name}</h1>

            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-dark)', fontFamily: 'var(--font-heading)', marginBottom: '1rem' }}>
              {formatPrice(product.price)}
            </div>

            {product.allowBarter && product.swapWantedItem && (
              <div
                style={{
                  background: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.9rem 1rem',
                  marginBottom: '1.15rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: '#0369a1', marginBottom: '0.25rem' }}>
                  <ArrowLeftRight size={16} /> Barter / Exchange Option Available
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  Seller accepts: <strong>{product.swapWantedItem}</strong>
                  {Number(product.swapBalanceAmount) > 0
                    ? ` + ${formatPrice(product.swapBalanceAmount)} minimal balance`
                    : ' (Even swap — ₹0 extra)'}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
              <span>Condition: <strong>{product.condition}</strong></span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Calendar size={14} /> Listed {formatDate(product.createdAt)}
              </span>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.45rem' }}>Description</h3>
              <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line', marginBottom: 0 }}>
                {product.description}
              </p>
            </div>

            {/* Seller Info */}
            <div style={{ background: 'var(--bg-page)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <User size={16} color="var(--primary)" /> {product.sellerName}
                </span>
                <span className="badge badge-green">
                  <ShieldCheck size={13} /> Verified RVCE Student
                </span>
              </div>
              {product.sellerPhone && (
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.3rem' }}>
                  <Phone size={14} /> Contact: {product.sellerPhone}
                </div>
              )}
              {product.sellerEmail && (
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem' }}>
                  <Mail size={14} /> {product.sellerEmail}
                </div>
              )}
            </div>

            {/* Non-profit direct exchange notice */}
            <div className="alert alert-info" style={{ fontSize: '0.84rem' }}>
              <Handshake size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Direct Campus Exchange:</strong> EcoSwap RVCE does not collect online payments or arrange shipping. Place a request to reserve this item, then meet on campus to inspect and pay directly.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {isOwner ? (
                <Link to={`/edit-product/${product.id}`} className="btn btn-secondary btn-lg" style={{ flex: 1 }}>
                  Edit Your Listing
                </Link>
              ) : isAvailable ? (
                <>
                  <Link to={`/buy/${product.id}`} className="btn btn-primary btn-lg" style={{ flex: 1 }}>
                    <ShoppingBag size={18} />
                    Buy Now ({formatPrice(product.price)})
                  </Link>
                  {product.allowBarter && (
                    <Link to={`/buy/${product.id}?mode=barter`} className="btn btn-secondary btn-lg" style={{ flex: 1 }}>
                      <ArrowLeftRight size={18} />
                      Propose Barter Swap
                    </Link>
                  )}
                </>
              ) : (
                <button type="button" className="btn btn-outline btn-lg" style={{ flex: 1 }} disabled>
                  Currently {product.status}
                </button>
              )}

              {!isOwner && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setReportOpen(true)}
                  title="Report inappropriate listing"
                >
                  <Flag size={16} /> Report
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Report Modal */}
        {reportOpen && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-card">
              <h3 style={{ marginBottom: '0.5rem' }}>Report Listing</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Help keep EcoSwap RVCE safe and genuine. Tell moderators why "{product.name}" should be reviewed.
              </p>
              <form onSubmit={handleReportSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="report-reason">Reason</label>
                  <select
                    id="report-reason"
                    className="form-control"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="report-notes">Additional Details (Optional)</label>
                  <textarea
                    id="report-notes"
                    rows={3}
                    className="form-control"
                    placeholder="Provide brief context..."
                    value={reportNotes}
                    onChange={(e) => setReportNotes(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setReportOpen(false)}
                    disabled={submittingReport}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-danger" disabled={submittingReport}>
                    {submittingReport ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
