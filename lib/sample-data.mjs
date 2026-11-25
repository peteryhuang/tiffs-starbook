// One-time removal of the requested preview records. Real history stays intact.
export function removeSampleData(previous) {
  if (previous.sampleDataVersion === 2) return previous;
  const state = structuredClone(previous);
  state.events = state.events.filter(entry => entry.sample !== true);
  state.rewards = state.rewards.filter(reward => reward.sample !== true);
  state.earned = state.events.reduce((total, entry) => total + (entry.type === 'award' && !entry.reversed ? entry.amount : 0), 0);
  const spent = state.events.reduce((total, entry) => total + (entry.type === 'redeem' && entry.status !== 'refunded' ? entry.amount : 0), 0);
  // Real redemptions made using preview stars remain honored without creating debt.
  state.balance = Math.max(0, state.earned - spent);
  state.sampleDataVersion = 2;
  return state;
}
