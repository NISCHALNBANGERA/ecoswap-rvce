import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Leaf,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from '../services/notificationService';
import { formatDateTime } from '../utils/constants';

export default function Navbar() {
  const { currentUser, userProfile, isVerifiedRVCE, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    if (!currentUser || !isVerifiedRVCE) {
      setNotifications([]);
      return;
    }
    const unsub = subscribeToNotifications(currentUser.uid, setNotifications);
    return () => unsub();
  }, [currentUser, isVerifiedRVCE]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header>
      <div className="notice-strip">
        Non-Profit Campus Platform • Exclusive to Verified <strong>@rvce.edu.in</strong> Students • Direct Campus Pickup & Peer-to-Peer Payment Only
      </div>

      <nav className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
            <div className="brand-icon">
              <Leaf size={22} />
            </div>
            <div className="brand-text-wrap">
              <span className="brand-name">EcoSwap RVCE</span>
              <span className="brand-tagline">Give Products a Second Life</span>
            </div>
          </Link>

          <form className="nav-search" onSubmit={handleSearchSubmit}>
            <Search size={17} className="nav-search-icon" />
            <input
              type="search"
              className="nav-search-input"
              placeholder="Search calculators, Arduino, books..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
            />
          </form>

          <div className="nav-links">
            <NavLink to="/marketplace" className="nav-link">
              <ShoppingBag size={16} />
              Browse
            </NavLink>
            <NavLink to="/sell" className="nav-link">
              <PlusCircle size={16} />
              Sell
            </NavLink>
            {isVerifiedRVCE && (
              <>
                <NavLink to="/seller-dashboard" className="nav-link">
                  <Store size={16} />
                  Seller Hub
                </NavLink>
                <NavLink to="/buyer-dashboard" className="nav-link">
                  <Package size={16} />
                  My Orders
                </NavLink>
                <NavLink to="/leaderboard" className="nav-link">
                  <Trophy size={16} />
                  Leaderboard
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className="nav-link">
                    <ShieldCheck size={16} />
                    Admin
                  </NavLink>
                )}
              </>
            )}
          </div>

          <div className="nav-actions">
            {currentUser ? (
              <>
                {isVerifiedRVCE && (
                  <div className="dropdown-wrap" ref={notifRef}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setNotifOpen((prev) => !prev);
                        setUserMenuOpen(false);
                      }}
                      aria-label="Notifications"
                    >
                      <Bell size={18} />
                      {unreadCount > 0 && (
                        <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
                      )}
                    </button>

                    {notifOpen && (
                      <div className="dropdown-menu">
                        <div className="dropdown-header">
                          <span>Notifications</span>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => markAllNotificationsRead(notifications)}
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        {notifications.length === 0 ? (
                          <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.map((item) => (
                            <div
                              key={item.id}
                              className={`notif-item ${item.isRead ? '' : 'unread'}`}
                              onClick={() => {
                                if (!item.isRead) markNotificationRead(item.id);
                                setNotifOpen(false);
                                if (item.title?.toLowerCase().includes('new order')) {
                                  navigate('/seller-dashboard');
                                } else if (item.orderId) {
                                  navigate('/buyer-dashboard');
                                } else if (item.productId) {
                                  navigate(`/product/${item.productId}`);
                                }
                              }}
                            >
                              <div className="notif-title">{item.title}</div>
                              <div className="notif-msg">{item.message}</div>
                              <div className="notif-time">{formatDateTime(item.createdAt)}</div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="dropdown-wrap desktop-only" ref={userMenuRef}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setUserMenuOpen((prev) => !prev);
                      setNotifOpen(false);
                    }}
                  >
                    <User size={16} />
                    <span>{userProfile?.name?.split(' ')[0] || 'Account'}</span>
                  </button>

                  {userMenuOpen && (
                    <div className="dropdown-menu dropdown-menu-sm">
                      <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{userProfile?.name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                          {currentUser.email}
                        </div>
                      </div>
                      <div style={{ padding: '0.4rem' }}>
                        <Link
                          to="/profile"
                          className="nav-link"
                          style={{ width: '100%' }}
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <User size={15} />
                          My Profile
                        </Link>
                        <Link
                          to="/seller-dashboard"
                          className="nav-link"
                          style={{ width: '100%' }}
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Store size={15} />
                          Seller Dashboard
                        </Link>
                        <Link
                          to="/buyer-dashboard"
                          className="nav-link"
                          style={{ width: '100%' }}
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Package size={15} />
                          Buyer Dashboard
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="nav-link"
                            style={{ width: '100%' }}
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <ShieldCheck size={15} />
                            Admin Panel
                          </Link>
                        )}
                        <button
                          type="button"
                          className="nav-link"
                          style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--danger)' }}
                          onClick={handleLogout}
                        >
                          <LogOut size={15} />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="desktop-only" style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  RVCE Sign Up
                </Link>
              </div>
            )}

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          <form onSubmit={handleSearchSubmit} style={{ marginBottom: '0.5rem' }}>
            <input
              type="search"
              className="form-control"
              placeholder="Search products on campus..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>

          <Link to="/marketplace" className="nav-link" onClick={() => setMobileOpen(false)}>
            <ShoppingBag size={16} /> Browse Marketplace
          </Link>
          <Link to="/sell" className="nav-link" onClick={() => setMobileOpen(false)}>
            <PlusCircle size={16} /> Sell a Product
          </Link>

          {currentUser ? (
            <>
              <Link to="/seller-dashboard" className="nav-link" onClick={() => setMobileOpen(false)}>
                <Store size={16} /> Seller Dashboard
              </Link>
              <Link to="/buyer-dashboard" className="nav-link" onClick={() => setMobileOpen(false)}>
                <Package size={16} /> Buyer Dashboard
              </Link>
              <Link to="/leaderboard" className="nav-link" onClick={() => setMobileOpen(false)}>
                <Trophy size={16} /> Eco-Leaderboard
              </Link>
              <Link to="/profile" className="nav-link" onClick={() => setMobileOpen(false)}>
                <User size={16} /> My Profile
              </Link>
              {isAdmin && (
                <Link to="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
                  <ShieldCheck size={16} /> Admin Panel
                </Link>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: 'var(--danger)', borderColor: '#fecaca', marginTop: '0.25rem' }}
                onClick={handleLogout}
              >
                <LogOut size={16} /> Sign Out
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
              <Link to="/login" className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
