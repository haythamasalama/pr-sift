// A small drawing for each of the small things, in the extension's own shapes. They are drawn in HTML so they follow the theme,
// and each one plays its own little move when you point at it.
const lines = (rows) => rows.map(([kind, width]) => `<i class="${kind}" style="--w:${width}%"></i>`).join('')
// One banner of a made-up shop, before and after its new design. It is a picture, so it has the same colours in light and dark.
const BANNERS = {
  before: `<path fill="#e4e6ea" d="M-2-2h204v154H-2z"/><path fill="none" stroke="#b9bec7" d="M12.5 12.5h175v125h-175z"/><g fill="#5d6470" text-anchor="middle"><text x="100" y="58" font-size="19" letter-spacing="1.5">WINTER SALE</text><text x="100" y="80" font-size="13">Up to 40% off</text><path d="M66 95h68v24H66z"/><text x="100" y="111" font-size="12" fill="#fff">Shop now</text></g>`,
  after: `<path fill="#6a3fd0" d="M-2-2h204v154H-2z"/><g font-weight="600" letter-spacing="-3"><text x="13" y="95" font-size="54" fill="#fff">Winter</text><text x="13" y="137" font-size="54" fill="#fff">sale</text></g><g class="off"><circle cx="165" cy="31" r="24" fill="#ffd04a"/><text x="164.5" y="36.5" font-size="16" font-weight="600" letter-spacing="-.6" text-anchor="middle" fill="#111">−40%</text></g>`,
}
const picture = (side, name, size) =>
  `<figure class="${side}"><figcaption>${name}</figcaption><svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${BANNERS[side]}</svg><small>${size}</small></figure>`

export const smallArt = (icon) => ({
  pictures: `<div class="art art-pictures">${picture('before', 'Before', '800 × 600 · 48.2 KB')}${picture('after', 'After', '800 × 600 · 21.4 KB')}</div>`,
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
