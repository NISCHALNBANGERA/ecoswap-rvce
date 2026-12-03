import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  CheckCircle2,
  Edit3,
  Inbox,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  PlusCircle,
  RotateCcw,
  ShoppingBag,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteProduct,
  getSellerProducts,
  relistProduct,
} from '../services/productService';
import {
  acceptOrder,
  cancelOrderBySeller,
  completeOrder,
  getSellerOrders,
} from '../services/orderService';
import {
  ORDER_STATUS,
  PRODUCT_STATUS,
  formatDate,
  formatDateTime,
  formatPrice,
} from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

export default function SellerDashboardPage() {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders');
  const [actionLoading, setActionLoading] = useState(false);

  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'danger',
    onConfirm: null,
  });

  const loadDashboard = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const [prods, ords] = await Promise.all([
        getSellerProducts(currentUser.uid),
        getSellerOrders(currentUser.uid),
      ]);
      setProducts(prods);
      setOrders(ords);
    } catch (err) {
      toast.error(err.message || 'Failed to load seller dashboard.');
    } finally {
      setLoading(false);
    }
  }, [currentUser, toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const activeListings = products.filter((p) => p.status === PRODUCT_STATUS.AVAILABLE);
  const reservedListings = products.filter((p) => p.status === PRODUCT_STATUS.RESERVED);
  const soldListings = products.filter((p) => p.status === PRODUCT_STATUS.SOLD);
  const incomingOrders = orders.filter(
    (o) => o.orderStatus === ORDER_STATUS.PENDING || o.orderStatus === ORDER_STATUS.ACCEPTED
  );

  const closeConfirm = () =>
    setConfirmState((prev) => ({ ...prev, open: false, onConfirm: null }));

  const runAction = async (fn, successMsg) => {
    setActionLoading(true);
    try {
      await fn();
      toast.success(successMsg);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Action failed.');
    } finally {
      setActionLoading(false);
      closeConfirm();
    }
  };

  const handleDeleteListing = (product) => {
    setConfirmState({
      open: true,
      title: 'Delete Listing?',
      message: `Are you sure you want to permanently remove "${product.name}"? This cannot be undone.`,
      confirmLabel: 'Delete Listing',
      variant: 'danger',
      onConfirm: () =>
        runAction(() => deleteProduct(product.id), 'Listing deleted.'),
    });
  };

  const handleAcceptOrder = (order) =>
    runAction(
      () => acceptOrder(order),
      'Order accepted! Buyer has been notified.'
    );

  const handleCompleteOrder = (order) => {
    setConfirmState({
      open: true,
      title: 'Mark Product as Sold?',
      message: `Confirm that you have handed over "${order.productName}" to ${order.buyerName} and received payment directly. The product will disappear from active marketplace listings.`,
      confirmLabel: 'Mark as Sold',
      variant: 'primary',
      onConfirm: () =>
        runAction(
          () => completeOrder(order),
          'Transaction completed! Product marked as SOLD.'
        ),
    });
  };

  const handleCancelReservation = (order) => {
    setConfirmState({
      open: true,
      title: 'Cancel Reservation?',
      message: `Cancel this reservation for "${order.productName}" and restore the product to AVAILABLE status for other RVCE students?`,
      confirmLabel: 'Cancel Reservation',
      variant: 'danger',
      onConfirm: () =>
        runAction(
          () => cancelOrderBySeller(order),
          'Reservation cancelled. Product is AVAILABLE again.'
        ),
    });
  };

  const handleRelist = (product) =>
    runAction(
      () => relistProduct(product.id),
      `"${product.name}" is now AVAILABLE again in the marketplace!`
    );

  if (loading) return <LoadingSpinner label="Loading your Seller Dashboard..." />;

  return (
    <div className="section-sm">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Seller Dashboard</h1>
            <p className="section-subtitle">
              Manage your listings, incoming buyer requests, reservations, and completed sales.
            </p>
          </div>
          <Link to="/sell" className="btn btn-primary">
            <PlusCircle size={17} /> List New Product
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-card-value" style={{ color: 'var(--primary)' }}>
              {incomingOrders.length}
            </div>
            <div className="stat-card-label">Incoming Active Orders</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">{activeListings.length}</div>
            <div className="stat-card-label">My Active Listings</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value" style={{ color: 'var(--warning)' }}>
              {reservedListings.length}
            </div>
            <div className="stat-card-label">Reserved Products</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value" style={{ color: 'var(--info)' }}>
              {soldListings.length}
            </div>
            <div className="stat-card-label">Sold Products</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs-bar">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <Inbox size={16} /> Incoming Orders ({orders.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            <ShoppingBag size={16} /> Active Listings ({activeListings.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'reserved' ? 'active' : ''}`}
            onClick={() => setActiveTab('reserved')}
          >
            <PackageCheck size={16} /> Reserved ({reservedListings.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'sold' ? 'active' : ''}`}
            onClick={() => setActiveTab('sold')}
          >
            <CheckCircle2 size={16} /> Sold ({soldListings.length})
          </button>
        </div>

        {/* Tab 1: Incoming Orders */}
        {activeTab === 'orders' && (
          <div>
            {orders.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="No incoming orders yet"
                description="When an RVCE student clicks Buy Now on one of your products, their order and pickup details will appear here."
              />
            ) : (
              orders.map((order) => (
                <div key={order.id} className="order-card">
                  <div style={{ display: 'flex', gap: '1rem', flex: 1, minWidth: 260 }}>
                    <img
                      src={order.productImage || 'https://placehold.co/120x120/eef6f0/15803d?text=Item'}
                      alt={order.productName}
                      style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                        <strong style={{ fontSize: '1.05rem' }}>{order.productName}</strong>
                        <span
                          className={`badge ${
                            order.orderStatus === ORDER_STATUS.PENDING
                              ? 'badge-amber'
                              : order.orderStatus === ORDER_STATUS.ACCEPTED
                                ? 'badge-blue'
                                : order.orderStatus === ORDER_STATUS.COMPLETED
                                  ? 'badge-green'
                                  : 'badge-red'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, color: 'var(--primary-dark)', marginBottom: '0.5rem' }}>
                        {order.orderType === 'BARTER' ? (
                          <span className="badge badge-blue" style={{ marginRight: '0.45rem' }}>
                            <ArrowLeftRight size={12} /> Barter: {order.barterOfferedItem}
                            {Number(order.barterBalanceAmount) > 0
                              ? ` + ${formatPrice(order.barterBalanceAmount)}`
                              : ''}
                          </span>
                        ) : (
                          formatPrice(order.productPrice)
                        )}{' '}
                        • Ordered {formatDateTime(order.createdAt)}
                      </div>

                      <div style={{ display: 'grid', gap: '0.28rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <User size={14} /> Buyer: <strong>{order.buyerName}</strong>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Mail size={14} /> {order.buyerEmail}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Phone size={14} /> {order.buyerPhone}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <MapPin size={14} /> Preferred Pickup: <strong>{order.pickupLocation}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'center', minWidth: 185 }}>
                    {order.orderStatus === ORDER_STATUS.PENDING && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAcceptOrder(order)}
                        disabled={actionLoading}
                      >
                        <CheckCircle2 size={15} /> Accept Order
                      </button>
                    )}

                    {(order.orderStatus === ORDER_STATUS.PENDING ||
                      order.orderStatus === ORDER_STATUS.ACCEPTED) && (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCompleteOrder(order)}
                          disabled={actionLoading}
                        >
                          <PackageCheck size={15} /> Mark as Sold
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
                          onClick={() => handleCancelReservation(order)}
                          disabled={actionLoading}
                        >
                          <XCircle size={15} /> Cancel Reservation
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Active Listings */}
        {activeTab === 'active' && (
          <div>
            {activeListings.length === 0 ? (
              <EmptyState
                title="No active listings"
                description="Products you list as AVAILABLE appear here."
                action={
                  <Link to="/sell" className="btn btn-primary">
                    <PlusCircle size={16} /> Sell a Product
                  </Link>
                }
              />
            ) : (
              <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
                {activeListings.map((product) => (
                  <div key={product.id} className="product-card">
                    <div className="product-img-wrap">
                      <img
                        src={product.imageUrls?.[0] || 'https://placehold.co/600x450/eef6f0/15803d?text=EcoSwap'}
                        alt={product.name}
                        className="product-img"
                      />
                      <span className="product-condition-badge">{product.condition}</span>
                    </div>
                    <div className="product-body">
                      <span className="product-category">{product.category}</span>
                      <h3 className="product-title">{product.name}</h3>
                      <div className="product-price">{formatPrice(product.price)}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                        Listed {formatDate(product.createdAt)} • Status: <strong>{product.status}</strong>
                      </div>
                      <div className="product-actions">
                        <Link to={`/edit-product/${product.id}`} className="btn btn-outline btn-sm">
                          <Edit3 size={14} /> Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteListing(product)}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Reserved Products */}
        {activeTab === 'reserved' && (
          <div>
            {reservedListings.length === 0 ? (
              <EmptyState
                title="No reserved products"
                description="Products with active pending or accepted orders appear here and are hidden from other buyers."
              />
            ) : (
              reservedListings.map((product) => {
                const matchingOrder = orders.find((o) => o.orderId === product.activeOrderId);
                return (
                  <div key={product.id} className="order-card">
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <img
                        src={product.imageUrls?.[0] || 'https://placehold.co/120x120/eef6f0/15803d?text=Item'}
                        alt={product.name}
                        style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                      />
                      <div>
                        <span className="badge badge-amber" style={{ marginBottom: '0.35rem' }}>
                          RESERVED
                        </span>
                        <h3 style={{ fontSize: '1.05rem', marginBottom: '0.2rem' }}>{product.name}</h3>
                        <div style={{ fontWeight: 700, color: 'var(--primary-dark)' }}>
                          {formatPrice(product.price)}
                        </div>
                        {matchingOrder && (
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                            Reserved by <strong>{matchingOrder.buyerName}</strong> ({matchingOrder.buyerPhone}) • Pickup: {matchingOrder.pickupLocation}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      {matchingOrder ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleCompleteOrder(matchingOrder)}
                            disabled={actionLoading}
                          >
                            <PackageCheck size={15} /> Mark as Sold
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
                            onClick={() => handleCancelReservation(matchingOrder)}
                            disabled={actionLoading}
                          >
                            <XCircle size={15} /> Cancel Reservation
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleRelist(product)}
                          disabled={actionLoading}
                        >
                          <RotateCcw size={15} /> Restore to Available
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 4: Sold Products */}
        {activeTab === 'sold' && (
          <div>
            {soldListings.length === 0 ? (
              <EmptyState
                title="No sold products yet"
                description="Completed sales remain recorded here for transparency and can be relisted anytime."
              />
            ) : (
              soldListings.map((product) => (
                <div key={product.id} className="order-card">
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <img
                      src={product.imageUrls?.[0] || 'https://placehold.co/120x120/eef6f0/15803d?text=Sold'}
                      alt={product.name}
                      style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                    />
                    <div>
                      <span className="badge badge-green" style={{ marginBottom: '0.35rem' }}>
                        SOLD
                      </span>
                      <h3 style={{ fontSize: '1.05rem', marginBottom: '0.2rem' }}>{product.name}</h3>
                      <div style={{ fontWeight: 700, color: 'var(--primary-dark)' }}>
                        {formatPrice(product.price)}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {product.category} • {product.condition} • Listed {formatDate(product.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRelist(product)}
                      disabled={actionLoading}
                    >
                      <RotateCcw size={15} /> Relist Product
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        loading={actionLoading}
        onConfirm={confirmState.onConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}
