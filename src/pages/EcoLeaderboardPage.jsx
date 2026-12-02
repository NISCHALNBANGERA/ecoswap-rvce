import { useEffect, useState } from 'react';
import { Award, Leaf, Trophy } from 'lucide-react';
import { getEcoImpactData } from '../services/ecoService';
import { getEcoBadgeForCounts } from '../utils/ecoBadges';
import { formatPrice } from '../utils/constants';
import EcoBadgeCard from '../components/EcoBadgeCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function EcoLeaderboardPage() {
  const [data, setData] = useState({
    myStats: { soldCount: 0, boughtCount: 0, highestCount: 0, totalTrades: 0, reusedValue: 0 },
    leaderboard: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const res = await getEcoImpactData();
      if (active) {
        setData(res);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading Campus Eco-Leaderboard..." />;

  return (
    <div className="section-sm">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="badge badge-green" style={{ marginBottom: '0.45rem' }}>
              <Leaf size={13} /> Calculated from Real Completed Trades
            </span>
            <h1 className="section-title">Campus Eco-Leaderboard &amp; Green Badges</h1>
            <p className="section-subtitle">
              Badges and rankings compare each student&apos;s completed <strong>Sold</strong> vs <strong>Bought</strong> items and award based on the higher count.
            </p>
          </div>
        </div>

        {/* Current User's Badge Card */}
        <div style={{ marginBottom: '2rem' }}>
          <EcoBadgeCard
            soldCount={data.myStats?.soldCount || 0}
            boughtCount={data.myStats?.boughtCount || 0}
          />
        </div>

        {/* Student Leaderboard Table */}
        <h2 style={{ fontSize: '1.3rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Trophy size={22} color="var(--primary)" /> Top EcoSwap RVCE Contributors
        </h2>

        {data.leaderboard.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No completed reuse trades yet"
            description="Complete a campus buy or sell order (Mark as Sold) to appear on the EcoSwap RVCE Leaderboard and unlock your First Reuse badge!"
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>RVCE Student</th>
                  <th>Sold</th>
                  <th>Bought</th>
                  <th>Highest (Sold / Bought)</th>
                  <th>Value Reused</th>
                  <th>Green Badge</th>
                </tr>
              </thead>
              <tbody>
                {data.leaderboard.map((row, idx) => {
                  const badgeInfo = getEcoBadgeForCounts(row.soldCount, row.boughtCount);
                  return (
                    <tr key={`${row.name}-${idx}`}>
                      <td>
                        <strong style={{ color: idx < 3 ? 'var(--primary)' : 'var(--text-main)' }}>
                          #{idx + 1}
                        </strong>
                      </td>
                      <td>
                        <strong>{row.name}</strong>
                      </td>
                      <td>{row.soldCount}</td>
                      <td>{row.boughtCount}</td>
                      <td>
                        <strong style={{ color: 'var(--primary-dark)' }}>
                          {badgeInfo.highestCount}
                        </strong>
                      </td>
                      <td>{formatPrice(row.reusedValue)}</td>
                      <td>
                        <span className={`badge ${badgeInfo.currentBadge.colorClass}`}>
                          <Award size={13} /> {badgeInfo.currentBadge.name}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
