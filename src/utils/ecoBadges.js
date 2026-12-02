export const ECO_BADGES = [
  {
    id: 'zero-waste-champion',
    name: 'Zero-Waste Champion',
    minCount: 10,
    colorClass: 'badge-green',
    accent: '#15803d',
    description: '10+ items sold or bought on EcoSwap RVCE',
  },
  {
    id: 'five-items-saved',
    name: '5 Items Saved',
    minCount: 5,
    colorClass: 'badge-blue',
    accent: '#0284c7',
    description: '5+ items sold or bought on EcoSwap RVCE',
  },
  {
    id: 'campus-recycler',
    name: 'Campus Recycler',
    minCount: 3,
    colorClass: 'badge-green',
    accent: '#0d9488',
    description: '3+ items sold or bought on EcoSwap RVCE',
  },
  {
    id: 'first-reuse',
    name: 'First Reuse',
    minCount: 1,
    colorClass: 'badge-amber',
    accent: '#d97706',
    description: '1+ item sold or bought on EcoSwap RVCE',
  },
  {
    id: 'eco-starter',
    name: 'Eco Starter',
    minCount: 0,
    colorClass: 'badge-slate',
    accent: '#64748b',
    description: 'Complete your first buy or sell to unlock First Reuse',
  },
];

export function getEcoBadgeForCounts(soldCount = 0, boughtCount = 0) {
  const sold = Number(soldCount || 0);
  const bought = Number(boughtCount || 0);
  const highestCount = Math.max(sold, bought);
  const dominantRole =
    highestCount === 0
      ? 'No completed trades yet'
      : sold >= bought
        ? `Top Role: Seller (${sold} sold)`
        : `Top Role: Buyer (${bought} bought)`;

  const currentBadge =
    ECO_BADGES.find((b) => highestCount >= b.minCount) || ECO_BADGES[ECO_BADGES.length - 1];

  const unlockedBadges = ECO_BADGES.filter((b) => b.minCount > 0 && highestCount >= b.minCount);
  const nextBadge = [...ECO_BADGES]
    .reverse()
    .find((b) => b.minCount > highestCount) || null;

  return {
    soldCount: sold,
    boughtCount: bought,
    highestCount,
    dominantRole,
    currentBadge,
    unlockedBadges,
    nextBadge,
    remainingForNext: nextBadge ? nextBadge.minCount - highestCount : 0,
  };
}
