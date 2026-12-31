// A small drawing for each of the small things, in the extension's own shapes. They are drawn in HTML so they follow the theme,
// and each one plays its own little move when you point at it.
const lines = (rows) => rows.map(([kind, width]) => `<i class="${kind}" style="--w:${width}%"></i>`).join('')
const picture = (cls) =>
  `<svg viewBox="0 0 120 74" preserveAspectRatio="xMidYMid slice" class="${cls}" aria-hidden="true"><path class="sky" d="M0 0h120v74H0z"/><circle class="sun" cx="86" cy="24" r="10"/><path class="hill" d="M0 74V52l30-22 26 24 18-12 46 32z"/></svg>`

export const smallArt = (icon) => ({
  pictures: `<div class="art art-pictures"><span>${picture('before')}<em>Before, 48 KB</em></span><span>${picture('after')}<em>After, 21 KB</em></span></div>`,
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
