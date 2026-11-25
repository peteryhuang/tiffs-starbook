export const initialState = () => ({ balance: 0, earned: 0, rewards: [], events: [], requests: [] });
const fail = message => { throw new Error(message); };
const amount = value => Number.isSafeInteger(value) && value > 0 && value <= 1000000 || fail('Choose a whole number between 1 and 1,000,000.');
const text = (value, max) => String(value ?? '').trim().slice(0, max);
export function transition(previous, action, role, now = new Date().toISOString()) {
  const s = structuredClone(previous);
  if (!action.requestId || typeof action.requestId !== 'string' || action.requestId.length > 100) fail('Missing request identifier.');
  if (s.requests.includes(action.requestId)) return s;
  const admin = () => role === 'admin' || fail('Only Peter can do that.');
  const event = (entry) => s.events.unshift({ id: action.requestId, date: now, ...entry });
  if (action.type === 'award') {
    admin(); amount(action.amount);
    if (!Number.isSafeInteger(s.balance + action.amount) || !Number.isSafeInteger(s.earned + action.amount)) fail('Star limit reached.');
    s.balance += action.amount; s.earned += action.amount;
    event({ type: 'award', amount: action.amount, note: text(action.note, 500) });
  } else if (action.type === 'reward') {
    admin(); amount(action.cost);
    const title = text(action.title, 80); if (!title) fail('Give your reward a name.');
    const stock = action.stock === null ? null : Number(action.stock);
    if (stock !== null && (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000)) fail('Quantity must be a nonnegative whole number.');
    const reward = { id: action.id || action.requestId, title, description: text(action.description, 300), emoji: text(action.emoji, 12) || '🎁', cost: action.cost, stock, active: action.active !== false };
    const i = s.rewards.findIndex(r => r.id === reward.id);
    if (action.id && i < 0) fail('Reward not found.');
    if (i < 0) s.rewards.push(reward); else s.rewards[i] = reward;
  } else if (action.type === 'redeem') {
    if (role !== 'recipient') fail('Only Tiff can redeem rewards.');
    const r = s.rewards.find(r => r.id === action.id);
    if (!r || !r.active || r.stock === 0) fail('This reward is no longer available.');
    if (action.cost !== r.cost) fail('The price changed. Please review the new price.');
    if (s.balance < r.cost) fail('You need a few more stars for this reward.');
    s.balance -= r.cost; if (r.stock !== null) r.stock--;
    event({ type: 'redeem', amount: r.cost, title: r.title, emoji: r.emoji, description: r.description, rewardId: r.id, status: 'ready' });
  } else if (action.type === 'fulfill' || action.type === 'refund') {
    admin(); const e = s.events.find(e => e.id === action.id && e.type === 'redeem');
    if (!e || e.status !== 'ready') fail('This redemption has already been handled.');
    e.status = action.type === 'fulfill' ? 'fulfilled' : 'refunded'; e.updated = now;
    if (action.type === 'refund') { s.balance += e.amount; const r = s.rewards.find(r => r.id === e.rewardId); if (r && r.stock !== null) r.stock++; }
  } else if (action.type === 'undo') {
    admin(); const e = s.events.find(e => e.id === action.id && e.type === 'award');
    if (!e || e.reversed) fail('This award has already been reversed.');
    if (s.balance < e.amount) fail('Those stars have been spent. Refund the relevant redemption first.');
    s.balance -= e.amount; s.earned -= e.amount; e.reversed = true;
  } else fail('Unknown action.');
  s.requests.push(action.requestId);
  return s;
}
