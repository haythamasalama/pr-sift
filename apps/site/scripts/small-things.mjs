// A small drawing for each of the small things, in the extension's own shapes. They are drawn in HTML so they follow the theme,
// and each one plays its own little move when you point at it.
const lines = (rows) => rows.map(([kind, width]) => `<i class="${kind}" style="--w:${width}%"></i>`).join('')
// A picture in three lines: its frame, its sun and its hill.
const picture = (hill) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="4"/><circle cx="8.7" cy="8.7" r="2.1"/><path d="${hill}"/></svg>`

export const smallArt = (icon) => ({
  pictures: `<div class="art art-pictures"><p>${picture('m20 13.7-1.7-1.7a2 2 0 0 0-2.8 0l-8 8')}Before<em>48 KB</em></p><p class="after">${picture('m21.5 15.2-3.2-3.2a2 2 0 0 0-2.8 0L6 21.5')}After<em>21 KB</em></p></div>`,
  comments: `<div class="art art-comments"><code class="add"><u>33</u>+ 'currency' => $account->currency,</code><p><b>T</b><span><strong>taylor</strong>Should this come from the plan?</span></p></div>`,
  split: `<div class="art art-split"><div class="switch"><s></s><span>Unified</span><span>Split</span></div><div class="panes"><div>${lines(
    [
      ['', 72],
      ['del', 88],
      ['', 54],
    ],
  )}</div><div>${lines([
    ['', 72],
    ['add', 64],
    ['', 54],
  ])}</div></div></div>`,
  find: `<div class="art art-find"><p>${icon('search', '')}<span>roundTo</span><em></em></p><code>$total = <mark>roundTo</mark>($sum, 2);</code><code>return <mark>roundTo</mark>($tax, 2);</code></div>`,
  filters: `<div class="art art-filters">${[
    ['Backend', 14],
    ['No tests', 31],
    ['Billing', 8],
    ['Vue only', 5],
  ]
    .map(([name, count]) => `<span>${name}<em>${count}</em></span>`)
    .join('')}<span class="plus">${icon('plus', '')}</span></div>`,
  slow: `<div class="art art-slow">${['invoices.php', 'usage.php', 'billing.php'].map((name, i) => `<p><span>${name}</span>${i === 2 ? `<b>${icon('refresh-cw', '')}Try again</b>` : ''}${icon('check', 'done')}</p>`).join('')}</div>`,
})
