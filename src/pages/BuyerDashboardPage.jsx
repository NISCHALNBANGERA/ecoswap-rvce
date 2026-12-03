import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Mail,
  MapPin,
  Package,
  Phone,
  ShoppingBag,
  User,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { cancelOrderByBuyer, getBuyerOrders } from '../services/orderService';
import {
  ORDER_STATUS,
  formatDateTime,
  formatPrice,
} from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import ListingAlertsPanel from '../components/ListingAlertsPanel';

export default function BuyerDashboardPage() {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);

  const loadOrders = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await getBuyerOrders(currentUser.uid);
      setOrders(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load your orders.');
    } finally {
      setLoading(false);
    }
  }, [currentUser, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;
    setCancelling(true);
    try {
      await cancelOrderByBuyer(orderToCancel);
      toast.success('Order cancelled. The product is now available to other students.');
      setOrderToCancel(null);
      await loadOrders();
    } catch (err) {
      toast.error(err.message || 'Could not cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  const activeCount = orders.filter(
    (o) => o.orderStatus === ORDER_STATUS.PENDING || o.orderStatus === ORDER_STATUS.ACCEPTED
  ).length;
  const completedCount = orders.filter((o) => o.orderStatus === ORDER_STATUS.COMPLETED).length;

  if (loading) return <LoadingSpinner label="Loading your Buyer Dashboard..." />;

  return (
    <div className="section-sm">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Buyer Dashboard & Orders</h1>
            <p className="section-subtitle">
              Track your active reservations, seller contact details, and past campus purchases.
            </p>
          </div>
          <Link to="/marketplace" className="btn btn-primary">
            <ShoppingBag size={17} /> Browse Marketplace
          </Link>
        </div>

        <div className="stats-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
          <div className="stat-card">
            <div className="stat-card-value">{orders.length}</div>
            <div className="stat-card-label">Total Orders</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value" style={{ color: 'var(--warning)' }}>
              {activeCount}
            </div>
            <div className="stat-card-label">Active Reservations</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value" style={{ color: 'var(--primary)' }}>
              {completedCount}
            </div>
            <div className="stat-card-label">Completed Purchases</div>
          </div>
        </div>

        <div style={{ marginBottom: '1.75rem' }}>
          <ListingAlertsPanel />
        </div>

        {orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="You haven't placed any orders yet"
            description="Explore available electronics, components, books, and calculators listed by RVCE students."
            action={
              <Link to="/marketplace" className="btn btn-primary">
                Explore Available Products
              </Link>
            }
          />
        ) : (
          <div>
            {orders.map((order) => (
              <div key={order.id} className="order-card">
                <div style={{ display: 'flex', gap: '1rem', flex: 1, minWidth: 260 }}>
                  <img
                    src={order.productImage || 'https://placehold.co/120x120/eef6f0/15803d?text=EcoSwap'}
                    alt={order.productName}
                    style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', flexShrink: 0 }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <strong style={{ fontSize: '1.08rem' }}>{order.productName}</strong>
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
                        <User size={14} /> Seller: <strong>{order.sellerName}</strong>
                      </span>
                      {order.sellerPhone && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Phone size={14} /> Seller Contact: {order.sellerPhone}
                        </span>
                      )}
                      {order.sellerEmail && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Mail size={14} /> Seller Email: {order.sellerEmail}
                        </span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <MapPin size={14} /> Pickup Location: <strong>{order.pickupLocation}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem' }}>
                  {order.orderStatus === ORDER_STATUS.PENDING && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
                      onClick={() => setOrderToCancel(order)}
                    >
                      <XCircle size={15} /> Cancel Request
                    </button>
                  )}
                  {order.orderStatus === ORDER_STATUS.ACCEPTED && (
                    <span className="badge badge-blue">
                      Meet seller at {order.pickupLocation}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(orderToCancel)}
        title="Cancel Order Request?"
        message={`Cancel your pending order for "${orderToCancel?.productName}"? This releases the reservation so other students can buy it.`}
        confirmLabel="Yes, Cancel Order"
        variant="danger"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setOrderToCancel(null)}
      />
    </div>
  );
}
