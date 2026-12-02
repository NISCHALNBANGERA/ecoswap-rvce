import { Award, CheckCircle2, Leaf, ShoppingBag, Store, Trophy } from 'lucide-react';
import { ECO_BADGES, getEcoBadgeForCounts } from '../utils/ecoBadges';

export default function EcoBadgeCard({ soldCount = 0, boughtCount = 0 }) {
  const info = getEcoBadgeForCounts(soldCount, boughtCount);
  const progressPct = info.nextBadge
    ? Math.min(100, Math.round((info.highestCount / info.nextBadge.minCount) * 100))
    : 100;

  return (
    <div
      className="card"
      style={{
        background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 70%)',
        borderColor: '#bbf7d0',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 'var(--radius-md)',
              background: info.currentBadge.accent,
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Award size={26} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              Verified Green Contributor Badge
            </div>
            <h3 style={{ fontSize: '1.25rem', margin: '0.15rem 0' }}>{info.currentBadge.name}</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
              {info.currentBadge.description} • <strong>{info.dominantRole}</strong>
            </p>
          </div>
        </div>

        <span className={`badge ${info.currentBadge.colorClass}`} style={{ fontSize: '0.85rem', padding: '0.35rem 0.8rem' }}>
          <Trophy size={14} /> Highest Count: {info.highestCount}
        </span>
      </div>

      {/* Sold vs Bought comparison */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Store size={14} color="var(--primary)" /> Items Sold
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--text-main)' }}>
            {info.soldCount}
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShoppingBag size={14} color="var(--primary)" /> Items Bought
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--text-main)' }}>
            {info.boughtCount}
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
            <Leaf size={14} color="var(--primary)" /> Highest (Sold or Bought)
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--primary)' }}>
            {info.highestCount}
          </div>
        </div>
      </div>

      {/* Progress to Next Badge */}
      {info.nextBadge ? (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
            <span>
              Next Badge: <strong>{info.nextBadge.name}</strong> ({info.nextBadge.minCount} items)
            </span>
            <span>
              {info.remainingForNext} more {info.remainingForNext === 1 ? 'item' : 'items'} to unlock
            </span>
          </div>
          <div style={{ height: 8, background: '#dcfce7', borderRadius: 99, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${progressPct}%`, background: 'var(--primary)', transition: 'width 0.3s ease' }} />
          </div>
        </div>
      ) : (
        <div className="alert alert-success" style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>
          <CheckCircle2 size={17} />
          <span>You unlocked the highest badge — <strong>Zero-Waste Champion</strong>!</span>
        </div>
      )}

      {/* Badge Tiers */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
        {[...ECO_BADGES]
          .filter((b) => b.minCount > 0)
          .reverse()
          .map((badge) => {
            const unlocked = info.highestCount >= badge.minCount;
            return (
              <span
                key={badge.id}
                className={`badge ${unlocked ? badge.colorClass : 'badge-slate'}`}
                style={{ opacity: unlocked ? 1 : 0.55 }}
              >
                {unlocked ? <CheckCircle2 size={12} /> : null}
                {badge.name} ({badge.minCount}+)
              </span>
            );
          })}
      </div>
    </div>
  );
}
