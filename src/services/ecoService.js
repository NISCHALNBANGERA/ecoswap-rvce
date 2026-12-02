import { supabase } from '../lib/supabaseClient';

export async function getEcoImpactData() {
  if (!supabase) {
    return {
      myStats: { soldCount: 0, boughtCount: 0, highestCount: 0, totalTrades: 0, reusedValue: 0 },
      leaderboard: [],
    };
  }

  try {
    const { data, error } = await supabase.rpc('get_eco_impact_data');
    if (error || !data) {
      return {
        myStats: { soldCount: 0, boughtCount: 0, highestCount: 0, totalTrades: 0, reusedValue: 0 },
        leaderboard: [],
      };
    }

    return {
      myStats: data.myStats || {
        soldCount: 0,
        boughtCount: 0,
        highestCount: 0,
        totalTrades: 0,
        reusedValue: 0,
      },
      leaderboard: data.leaderboard || [],
    };
  } catch {
    return {
      myStats: { soldCount: 0, boughtCount: 0, highestCount: 0, totalTrades: 0, reusedValue: 0 },
      leaderboard: [],
    };
  }
}
