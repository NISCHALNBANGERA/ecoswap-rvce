import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Package,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  adminRemoveProduct,
  adminUpdateReportStatus,
  getAdminDashboardData,
} from '../services/adminService';
import { formatDate, formatDateTime, formatPrice } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

export default function AdminPage() {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState({ users: [], products: [], orders: [], reports: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('reports');
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminDashboardData();
      setData(res);
    } catch (err) {
      toast.error(err.message || 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleRemoveProduct = async () => {
    if (!confirmTarget) return;
    setActionLoading(true);
    try {
      await adminRemoveProduct({
        productId: confirmTarget.productId,
        productName: confirmTarget.productName,
        sellerId: confirmTarget.sellerId,
        adminId: currentUser.uid,
        reason: confirmTarget.reason || 'Violated EcoSwap RVCE guidelines',
      });
      if (confirmTarget.reportId) {
        await adminUpdateReportStatus(confirmTarget.reportId, 'Action Taken');
      }
      toast.success('Listing removed and seller notified.');
      setConfirmTarget(null);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove listing.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReportStatus = async (reportId, status) => {
    setActionLoading(true);
    try {
      await adminUpdateReportStatus(reportId, status);
      toast.success(`Report marked as ${status}.`);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message || 'Failed to update report.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading EcoSwap RVCE Admin Panel..." />;

  const pendingReports = data.reports.filter((r) => r.status === 'Pending');

  return (
    <div className="section-sm">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="badge badge-blue" style={{ marginBottom: '0.4rem' }}>
              <ShieldCheck size={14} /> Authorized Administrator Access
            </span>
            <h1 className="section-title">Platform Moderation & Admin Panel</h1>
            <p className="section-subtitle">
              Monitor registered RVCE users, product listings, orders, and student reports.
            </p>
          </div>
        </div>

        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-card-value">{data.users.length}</div>
            <div className="stat-card-label">Verified Students</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">{data.products.length}</div>
            <div className="stat-card-label">Total Listings</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">{data.orders.length}</div>
            <div className="stat-card-label">Total Orders</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value" style={{ color: 'var(--danger)' }}>
              {pendingReports.length}
            </div>
            <div className="stat-card-label">Pending Reports</div>
          </div>
        </div>

        <div className="tabs-bar">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <Flag size={16} /> Reports ({data.reports.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <ShoppingBag size={16} /> All Listings ({data.products.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} /> Users ({data.users.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <Package size={16} /> Orders ({data.orders.length})
          </button>
        </div>

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div>
            {data.reports.length === 0 ? (
              <EmptyState
                icon={Flag}
                title="No reported listings"
                description="All clear! Student-submitted reports will appear here."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Reason</th>
                      <th>Reporter</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.reports.map((rep) => {
                      const prod = data.products.find((p) => p.id === rep.productId);
                      return (
                        <tr key={rep.id}>
                          <td><strong>{rep.productName || rep.productId}</strong></td>
                          <td>{rep.reason}</td>
                          <td>{rep.reporterEmail}</td>
                          <td>{formatDateTime(rep.createdAt)}</td>
                          <td>
                            <span
                              className={`badge ${
                                rep.status === 'Pending'
                                  ? 'badge-amber'
                                  : rep.status === 'Action Taken'
                                    ? 'badge-green'
                                    : 'badge-slate'
                              }`}
                            >
                              {rep.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              {prod && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() =>
                                    setConfirmTarget({
                                      productId: prod.id,
                                      productName: prod.name,
                                      sellerId: prod.sellerId,
                                      reportId: rep.id,
                                      reason: rep.reason,
                                    })
                                  }
                                  disabled={actionLoading}
                                >
                                  <Trash2 size={14} /> Remove Item
                                </button>
                              )}
                              {rep.status === 'Pending' && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => handleReportStatus(rep.id, 'Dismissed')}
                                  disabled={actionLoading}
                                >
                                  <XCircle size={14} /> Dismiss
                                </button>
                              )}
                              {rep.status === 'Pending' && !prod && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleReportStatus(rep.id, 'Action Taken')}
                                  disabled={actionLoading}
                                >
                                  <CheckCircle2 size={14} /> Resolve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* All Products Tab */}
        {activeTab === 'products' && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Seller</th>
                  <th>Status</th>
                  <th>Listed</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((prod) => (
                  <tr key={prod.id}>
                    <td><strong>{prod.name}</strong></td>
                    <td>{prod.category}</td>
                    <td>{formatPrice(prod.price)}</td>
                    <td>{prod.sellerName}</td>
                    <td>
                      <span
                        className={`badge ${
                          prod.status === 'AVAILABLE'
                            ? 'badge-green'
                            : prod.status === 'RESERVED'
                              ? 'badge-amber'
                              : 'badge-slate'
                        }`}
                      >
                        {prod.status}
                      </span>
                    </td>
                    <td>{formatDate(prod.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() =>
                          setConfirmTarget({
                            productId: prod.id,
                            productName: prod.name,
                            sellerId: prod.sellerId,
                            reason: 'Removed by platform administrator',
                          })
                        }
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>RVCE Email</th>
                  <th>Phone</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    <td>{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Buyer</th>
                  <th>Seller</th>
                  <th>Pickup Spot</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((ord) => (
                  <tr key={ord.id}>
                    <td><strong>{ord.productName}</strong></td>
                    <td>{formatPrice(ord.productPrice)}</td>
                    <td>{ord.buyerName}</td>
                    <td>{ord.sellerName}</td>
                    <td>{ord.pickupLocation}</td>
                    <td>
                      <span className="badge badge-slate">{ord.orderStatus}</span>
                    </td>
                    <td>{formatDateTime(ord.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Remove Prohibited Listing?"
        message={`Remove "${confirmTarget?.productName}" from EcoSwap RVCE and notify the seller?`}
        confirmLabel="Remove Listing"
        variant="danger"
        loading={actionLoading}
        onConfirm={handleRemoveProduct}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
