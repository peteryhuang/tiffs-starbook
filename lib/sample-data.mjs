// One-time sample fixture requested by Peter. Never replaces existing records.
export function withSampleData(previous) {
  if (previous.sampleDataVersion === 1) return previous;
  const state = structuredClone(previous);
  const date = days => new Date(Date.UTC(2026, 10, 25, 4) - days * 86400000).toISOString();
  const notes = ['For making me laugh on a busy day.', 'For the sweetest little surprise.', 'For being my favorite adventure buddy.', 'For a thoughtful message when I needed it.', 'For turning an ordinary evening into a lovely one.', 'For cheering me on.', 'For sharing your last bite.', 'For a cozy Sunday together.', 'For being so wonderfully you.', 'A little gold, just because.'];
  const offsets = [70, 56, 45, 32, 21, 14, 10, 6, 2, 0];
  const awards = notes.map((note, i) => ({ id: `sample-award-${i+1}`, type: 'award', amount: 1, note, date: date(offsets[i]), sample: true }));
  const definitions = [
    ['🧋', 'Your favorite drink', 'A little pick-me-up, on Peter.'],
    ['🍿', 'You pick the movie', 'Your film, your snacks, our night.'],
    ['💆', 'Time to unwind', 'One very well-earned massage.'],
    ['🥞', 'Breakfast in bed', 'A slow morning and something delicious.'],
    ['🧺', 'A picnic for two', 'Good food, fresh air, and a little time together.'],
  ];
  const rewards = definitions.map(([emoji,title,description],i)=>({ id: `sample-reward-${i+1}`, emoji, title, description, cost: 1, stock: null, active: true, sample: true }));
  const redemptions = rewards.map((r,i)=>({id:`sample-redemption-${i+1}`,type:'redeem',amount:r.cost,title:r.title,emoji:r.emoji,description:r.description,rewardId:r.id,status:i<3?'fulfilled':'ready',date:date([20,13,9,5,1][i]),...(i<3?{updated:date([19,12,8][i])}:{}),sample:true}));
  state.balance += 5;
  state.earned += 10;
  state.rewards.push(...rewards);
  state.events.push(...awards, ...redemptions);
  state.events.sort((a,b)=>b.date.localeCompare(a.date));
  state.sampleDataVersion = 1;
  return state;
}
