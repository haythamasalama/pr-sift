// The large panels of the core features on the home page. They draw the extension's own dark UI in HTML, so they stay
// sharp at any width and their text can be read, searched and translated. src/main.js runs the clicks.

export const windowBox = (cls, inner) =>
  `<div class="dark w-full overflow-hidden rounded-xl border border-line bg-paper text-ink shadow-[0_24px_60px_-24px_rgb(0_0_0/0.55)] ${cls}">${inner}</div>`

const box = (cls = '') =>
  `<span class="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-muted/60 text-transparent group-aria-pressed/row:border-ink group-aria-pressed/row:bg-ink group-aria-pressed/row:text-paper ${cls}"><svg viewBox="0 0 16 16" class="size-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg></span>`

const line = (n, sign, html, tone = '') => {
  const bg = { add: 'bg-add-bg', del: 'bg-del-bg', picked: 'bg-[rgb(187_128_9/0.3)]' }[tone] ?? ''
  const mark = { add: 'text-add', del: 'text-del', picked: 'text-add' }[tone] ?? 'text-muted'
  return `<div class="flex font-mono text-[12.5px] leading-6 ${bg}"><span class="w-10 shrink-0 pe-3 text-right text-muted">${n}</span><span class="w-4 shrink-0 ${mark}">${sign}</span><span class="min-w-0 truncate pe-3">${html}</span></div>`
}

const NOISE = [
  ['tests/', 97],
  ['lang/', 72],
  ['.claude/', 16],
  ['docs/', 14],
  ['Lock files', 2],
  ['.github/', 1],
]
const MATTER = [
  ['src/Domain/Billing/Actions/', 'GenerateInvoice.php', 14, 3],
  ['src/Domain/Billing/Models/', 'Invoice.php', 62, 8],
  ['src/Domain/Billing/Usage/', 'UsageMeter.php', 41, 6],
  ['src/Domain/Billing/Usage/', 'UsageRepository.php', 38, 0],
  ['src/Domain/Billing/Enums/', 'InvoiceStatus.php', 2, 1],
  ['src/Presentation/Controllers/', 'InvoiceController.php', 33, 4],
]

export function hideVisual(icon) {
  const total = NOISE.reduce((sum, [, n]) => sum + n, 0) + 12
  return windowBox(
    '',
    `<div data-noise data-total="${total}">
      <div class="flex items-center gap-3 border-b border-line px-4 py-3 text-sm sm:px-5">
        <span class="min-w-0 flex-1 truncate font-medium">Usage-based invoices for the business portal</span>
        <span class="shrink-0 tabular-nums"><strong class="font-semibold" data-noise-left>12</strong> <span class="text-muted">of ${total} files</span></span>
      </div>
      <div class="grid md:grid-cols-[17rem_1fr]">
        <div class="border-b border-line p-3 md:border-e md:border-b-0">
          <p class="px-2 pb-1.5 text-[13px] text-muted">Hidden, click to bring back</p>
          <div class="grid">
          ${NOISE.map(([name, n]) => `<button type="button" data-noise-row="${n}" aria-pressed="true" class="group/row flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-start text-sm hover:bg-ink/8">${icon('folder', 'size-4 shrink-0 text-muted')}<span class="min-w-0 truncate font-mono text-[13px] group-aria-pressed/row:text-muted group-aria-pressed/row:line-through">${name}</span><span class="ms-auto text-xs text-muted tabular-nums">${n}</span>${icon('eye-off', 'size-3.5 shrink-0 text-del opacity-0 group-aria-pressed/row:opacity-100')}</button>`).join('\n          ')}
          </div>
        </div>
        <ul class="py-3">
          ${MATTER.map(([dir, name, add, del]) => `<li class="flex h-9 items-center gap-3 px-4 font-mono text-[13px] sm:px-5">${icon('square-dot', 'size-3.5 shrink-0 text-modified')}<span class="min-w-0 flex-1 truncate"><span class="hidden text-muted sm:inline">${dir}</span>${name}</span><span class="shrink-0 text-xs"><span class="text-add">+${add}</span> <span class="text-del">−${del}</span></span></li>`).join('\n          ')}
          <li class="flex h-9 items-center px-4 text-sm text-muted sm:px-5">and 6 more worth reading</li>
        </ul>
      </div>
    </div>`,
  )
}

export function pushVisual(icon) {
  const files = [
    ['src/Domain/Billing/Usage/', 'UsageMeter.php'],
    ['src/Domain/Billing/Usage/', 'UsageRepository.php'],
    ['src/Domain/Billing/Enums/', 'InvoiceStatus.php'],
  ]
  return windowBox(
    'p-3 sm:p-4',
    `<div class="flex flex-wrap items-center gap-x-3 gap-y-2 px-1 pb-3 text-sm">
      ${icon('circle-alert', 'size-[18px] shrink-0 text-attention')}<span class="font-semibold">New changes</span>
      <span class="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-[13px] text-muted"><span class="size-1.5 rounded-full bg-attention"></span><strong class="font-semibold text-ink">3</strong> changed since last view</span>
      <span class="ms-auto inline-flex items-center gap-2 rounded-md bg-[#9e6a03] px-3 py-1.5 text-[13px] font-medium text-white">${icon('refresh-cw', 'size-3.5')}Refresh</span>
    </div>
    <ul class="flex flex-col gap-2">
      ${files.map(([dir, name]) => `<li class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line bg-raised px-3.5 py-3"><span class="size-2 shrink-0 rounded-full bg-attention"></span><span class="flex min-w-0 basis-4/5 font-mono text-[13px] whitespace-nowrap sm:flex-1 sm:basis-0"><span class="hidden truncate text-muted sm:block">${dir}</span>${name}</span><span class="ms-5 rounded-md border sm:ms-0 border-attention/60 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-attention">Changed since last view</span></li>`).join('\n      ')}
      <li class="flex items-center gap-3 rounded-lg border border-line px-3.5 py-3 text-sm text-muted">${icon('check', 'size-4 text-add')}209 files you already read<span class="ms-auto text-xs">Viewed</span></li>
    </ul>`,
  )
}

// The swatch and the code read the extension's own theme files, which the build copies next to style.css.
const THEMES = [
  ['prsift', 'PR Sift'],
  ['github', 'GitHub'],
  ['minimal', 'Minimal'],
  ['soft', 'Soft'],
  ['mono', 'Mono'],
]
const CODES = [
  ['github', 'GitHub'],
  ['one', 'One'],
  ['catppuccin', 'Catppuccin'],
  ['gruvbox', 'Gruvbox'],
  ['solarized', 'Solarized'],
  ['tokyo-night', 'Tokyo Night'],
  ['night-owl', 'Night Owl'],
]

export function themesVisual(icon) {
  const hl = (name, text) => `<span style="color:var(--hl-${name})">${text}</span>`
  const row = (n, sign, html, tone = '') =>
    `<div class="flex leading-6" style="${tone ? `background:var(--${tone}-bg)` : ''}"><span class="w-9 shrink-0 pe-3 text-right" style="color:var(--muted-foreground)">${n}</span><span class="w-4 shrink-0" style="color:var(--${tone || 'muted'}-${tone ? 'fg' : 'foreground'})">${sign}</span><span class="min-w-0 truncate pe-2">${html}</span></div>`
  const pane = (dark) =>
    `<div data-theme-pane="${dark ? 'dark' : 'light'}" data-style="prsift" class="ps-root ${dark ? 'dark' : 'light'} min-w-0 overflow-hidden border shadow-[0_18px_40px_-24px_rgb(0_0_0/0.5)]" style="background:var(--background);color:var(--foreground);border-color:var(--border);border-radius:var(--radius);font-family:var(--app-font, inherit)">
      <div class="flex items-center gap-2 border-b px-3 py-2.5 text-[13px]" style="border-color:var(--border);background:var(--sidebar)">${icon('square-dot', 'size-3.5 shrink-0')}<span class="min-w-0 flex-1 truncate">InvoiceStatus.php</span><span style="color:var(--add-fg)">+2</span><span style="color:var(--del-fg)">−1</span><span class="px-2.5 py-1 text-xs font-medium" style="background:var(--success);color:var(--success-foreground);border-radius:var(--radius)">Approve</span></div>
      <div class="py-1.5 text-[12.5px]" style="font-family:var(--app-mono, var(--font-mono))">
        ${row(6, '', `${hl('keyword', 'enum')} ${hl('entity', 'InvoiceStatus')}: ${hl('keyword', 'string')} {`)}
        ${row(7, '', `&nbsp;&nbsp;${hl('keyword', 'case')} ${hl('variable', 'Draft')} = ${hl('string', "'draft'")};`)}
        ${row(8, '−', `&nbsp;&nbsp;${hl('keyword', 'case')} ${hl('variable', 'Closed')} = ${hl('string', "'closed'")};`, 'del')}
        ${row(8, '+', `&nbsp;&nbsp;${hl('keyword', 'case')} ${hl('variable', 'Void')} = ${hl('string', "'void'")};`, 'add')}
        ${row(9, '+', `&nbsp;&nbsp;${hl('keyword', 'case')} ${hl('variable', 'Paid')} = ${hl('string', "'paid'")};`, 'add')}
        ${row(10, '', `&nbsp;&nbsp;${hl('comment', '// three more states')}`)}
        ${row(11, '', '}')}
      </div>
    </div>`
  const picker = (label, attr, items) =>
    `<div><p class="text-sm font-medium text-on-field">${label}</p><div role="group" aria-label="${label}" class="mt-2 flex flex-wrap gap-1.5">${items.map(([value, name], i) => `<button type="button" ${attr}="${value}" aria-pressed="${i === 0}" class="h-9 cursor-pointer rounded-md border border-on-field/25 px-3 text-sm text-on-field transition-colors hover:border-on-field aria-pressed:border-on-field aria-pressed:bg-on-field aria-pressed:text-field-themes">${name}</button>`).join('')}</div></div>`
  return `<div data-themes class="flex flex-col gap-6">
    <div class="grid gap-5 lg:grid-cols-[auto_1fr] lg:gap-10">${picker('Theme', 'data-pick-theme', THEMES)}${picker('Code colors', 'data-pick-code', CODES)}</div>
    <div class="grid gap-4 md:grid-cols-2">${pane(false)}${pane(true)}</div>
  </div>`
}

export function mergeVisual(icon) {
  const people = [
    ['Claude', 'noreply@anthropic.com', false],
    ['Taylor', 'taylor@storefront.dev', true],
    ['Codex', 'codex@openai.com', false],
  ]
  const field = (label, value) =>
    `<div><p class="text-[13px] font-medium">${label}</p><p class="mt-1.5 truncate rounded-md border border-line bg-raised px-3 py-2 font-mono text-[12.5px]">${value}</p></div>`
  return windowBox(
    'mx-auto max-w-[480px] text-sm',
    `<div class="border-b border-line px-5 py-3.5"><p class="font-semibold">Squash and merge</p><p class="mt-0.5 text-[13px] text-muted">Into main from feat/usage-invoices</p></div>
    <div class="flex flex-col gap-4 px-5 py-4">
      ${field('Commit title', 'feat(billing): usage-based invoices (#482)')}
      <div><p class="text-[13px] font-medium">Co-authors</p><p class="mt-0.5 text-[13px] text-muted">Unchecked people stay off next time.</p>
      <div class="mt-2 flex flex-col">
        ${people.map(([name, mail, on]) => `<button type="button" data-press aria-pressed="${on}" class="group/row flex h-9 cursor-pointer items-center gap-2.5 text-start font-mono text-[12.5px] text-muted aria-pressed:text-ink">${box()}<span class="min-w-0 truncate">${name} &lt;${mail}&gt;</span></button>`).join('\n        ')}
      </div></div>
    </div>
    <div class="flex justify-end border-t border-line px-5 py-3"><button type="button" data-merge class="group/m inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-[#1a7f37] px-3.5 font-medium text-white hover:bg-[#176f30]"><span class="contents group-data-[done]/m:hidden">${icon('git-merge', 'size-4')}Squash and merge</span><span class="hidden items-center gap-2 group-data-[done]/m:inline-flex">${icon('check', 'size-4')}Merged</span></button></div>`,
  )
}

export function notesVisual(icon) {
  const v = (t) => `<span class="text-code-fn">${t}</span>`
  return windowBox(
    '',
    `<div class="flex items-center gap-3 border-b border-line px-4 py-3 text-[13px]">${icon('square-dot', 'size-4 shrink-0 text-modified')}<span class="flex min-w-0 flex-1 font-mono whitespace-nowrap"><span class="hidden truncate text-muted sm:block">src/Domain/Billing/Actions/</span>GenerateInvoice.php</span><span class="text-add">+14</span><span class="text-del">−3</span></div>
    <div class="pt-1.5">
      ${line(19, '', '{')}
      ${line(20, '−', `$lines = $account->subscriptions->${v('map')}(…);`, 'del')}
      ${line(20, '+', '$lines = $account->subscriptions', 'picked')}
      ${line(21, '+', `&nbsp;&nbsp;->${v('map')}(fn ($sub) => InvoiceLine::${v('for')}($sub))`, 'picked')}
      ${line(22, '+', `&nbsp;&nbsp;->${v('merge')}($this->usage->${v('linesFor')}($account));`, 'picked')}
    </div>
    <div class="px-4 py-4 text-sm">
      <p class="font-medium">Lines 20–22</p>
      <p class="mt-2 min-h-20 rounded-md border-2 border-ink/80 px-3 py-2.5">Do plan discounts still apply to usage lines?</p>
      <div class="mt-3 flex flex-wrap items-center gap-2"><span class="rounded-md bg-ink px-3 py-1.5 font-medium text-paper">Save note</span><span class="rounded-md border border-line px-3 py-1.5">Cancel</span><span class="ms-auto inline-flex items-center gap-1.5 text-muted">${icon('lock', 'size-3.5')}Only you see it</span></div>
    </div>`,
  )
}
