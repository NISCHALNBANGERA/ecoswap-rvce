import { Link } from 'react-router-dom';
import { Leaf, Mail, MapPin, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
              <div className="brand-icon" style={{ width: 36, height: 36 }}>
                <Leaf size={20} />
              </div>
              <div>
                <div style={{ color: '#ffffff', fontWeight: 800, fontFamily: 'var(--font-heading)', fontSize: '1.1rem' }}>
                  EcoSwap RVCE
                </div>
                <div style={{ color: '#4ade80', fontSize: '0.75rem', fontWeight: 600 }}>
                  Reuse. Resell. Reduce E-Waste.
                </div>
              </div>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.65 }}>
              A non-profit, college-exclusive student marketplace for RV College of Engineering (RVCE) promoting sustainable consumption, e-waste reduction, and campus resource reuse.
            </p>
            <div className="badge badge-green" style={{ marginTop: '0.5rem' }}>
              <ShieldCheck size={14} /> Zero Commission • Direct Campus Exchange
            </div>
          </div>

          <div>
            <h4>Marketplace</h4>
            <ul className="footer-links">
              <li><Link to="/marketplace">Browse Products</Link></li>
              <li><Link to="/sell">Sell an Item</Link></li>
              <li><Link to="/seller-dashboard">Seller Dashboard</Link></li>
              <li><Link to="/buyer-dashboard">Buyer Dashboard</Link></li>
              <li><Link to="/profile">Account Profile</Link></li>
            </ul>
          </div>

          <div>
            <h4>Top Categories</h4>
            <ul className="footer-links">
              <li><Link to="/marketplace?category=Electronic%20Components">Electronic Components</Link></li>
              <li><Link to="/marketplace?category=Engineering%20Books">Engineering Books</Link></li>
              <li><Link to="/marketplace?category=Calculators">Calculators</Link></li>
              <li><Link to="/marketplace?category=Laptops%20and%20Accessories">Laptops & Accessories</Link></li>
              <li><Link to="/marketplace?category=Electronics%20and%20Gadgets">Electronics & Gadgets</Link></li>
            </ul>
          </div>

          <div>
            <h4>Campus & Contact</h4>
            <ul className="footer-links" style={{ color: '#94a3b8' }}>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <MapPin size={16} style={{ flexShrink: 0, marginTop: 3, color: '#4ade80' }} />
                <span>RV College of Engineering, Mysore Road, Bengaluru - 560059</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Mail size={16} style={{ flexShrink: 0, color: '#4ade80' }} />
                <span>ecoswap@rvce.edu.in</span>
              </li>
              <li style={{ fontSize: '0.8rem', marginTop: '0.4rem', color: '#64748b' }}>
                EcoSwap RVCE does not process payments, own inventory, or arrange delivery. Buyers & sellers coordinate directly on campus.
              </li>
            </ul>
          </div>

          <div>
            <h4>Developers</h4>
            <ul className="footer-links" style={{ color: '#cbd5e1' }}>
              <li>Nischal N Bangera</li>
              <li>Nithin S Naik</li>
              <li>Mithil M</li>
              <li>Nived S</li>
              <li>Harsha T Patel</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} EcoSwap RVCE • "Give Products a Second Life."</span>
          <span>Aligned with UN SDG 12, SDG 9 & SDG 11</span>
        </div>
      </div>
    </footer>
  );
}
