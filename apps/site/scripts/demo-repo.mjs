// The made-up repository behind the live demo: its code, and the pull requests that are open in it.
import { DIFF, TITLE } from '../../../tools/capture/demo-pr.mjs'

const SHOP = {
  'src/Domain/Cart/Cart.php': String.raw`<?php

namespace Domain\Cart;

use Domain\Shop\Models\Coupon;
use Domain\Shop\Models\Product;
use Illuminate\Support\Collection;

final class Cart
{
    /** @var Collection<int, CartLine> */
    private Collection $lines;

    private ?Coupon $coupon = null;

    public function __construct()
    {
        $this->lines = collect();
    }

    public function add(Product $product, int $quantity = 1): void
    {
        $line = $this->lines->get($product->id);

        $this->lines->put($product->id, new CartLine(
            product: $product,
            quantity: ($line?->quantity ?? 0) + $quantity,
        ));
    }

    public function apply(Coupon $coupon): void
    {
        if ($coupon->isExpired()) {
            throw CartException::couponExpired($coupon);
        }

        $this->coupon = $coupon;
    }

    public function total(): int
    {
        $sum = $this->lines->sum(fn (CartLine $line) => $line->total());

        return $this->coupon ? $this->coupon->discount($sum) : $sum;
    }
}
`,
  'src/Domain/Cart/CartException.php': String.raw`<?php

namespace Domain\Cart;

use Domain\Shop\Models\Coupon;
use RuntimeException;

final class CartException extends RuntimeException
{
    public static function couponExpired(Coupon $coupon): self
    {
        return new self("The coupon {$coupon->code} has expired.");
    }
}
`,
  'src/Domain/Cart/CartLine.php': String.raw`<?php

namespace Domain\Cart;

use Domain\Shop\Models\Product;

final readonly class CartLine
{
    public function __construct(
        public Product $product,
        public int $quantity,
    ) {}

    public function total(): int
    {
        return $this->product->price * $this->quantity;
    }
}
`,
  'src/Domain/Shop/Models/Coupon.php': String.raw`<?php

namespace Domain\Shop\Models;

use Illuminate\Database\Eloquent\Model;

final class Coupon extends Model
{
    protected $casts = ['expires_at' => 'datetime'];

    public function isExpired(): bool
    {
        return $this->expires_at?->isPast() ?? false;
    }

    public function discount(int $sum): int
    {
        return (int) round($sum * (100 - $this->percent) / 100);
    }
}
`,
  'src/Domain/Shop/Models/Product.php': String.raw`<?php

namespace Domain\Shop\Models;

use Illuminate\Database\Eloquent\Model;

final class Product extends Model
{
    protected $fillable = ['name', 'price', 'stock'];
}
`,
  'resources/js/components/CartDrawer.vue': String.raw`<script setup lang="ts">
import { computed } from 'vue'
import { useCart } from '../composables/useCart'
import { formatMoney } from '../lib/money'
import CouponField from './CouponField.vue'

const { lines, total, remove } = useCart()
const empty = computed(() => lines.value.length === 0)
</script>

<template>
  <aside aria-label="Cart">
    <p v-if="empty">Your cart is empty.</p>
    <ul v-else>
      <li v-for="line in lines" :key="line.id">
        {{ line.name }} × {{ line.quantity }}
        <button type="button" @click="remove(line.id)">Remove</button>
      </li>
    </ul>
    <CouponField />
    <strong>{{ formatMoney(total) }}</strong>
  </aside>
</template>
`,
  'resources/js/components/CouponField.vue': String.raw`<script setup lang="ts">
import { ref } from 'vue'
import { useCart } from '../composables/useCart'

const code = ref('')
const { applyCoupon, error } = useCart()
</script>

<template>
  <form @submit.prevent="applyCoupon(code)">
    <input v-model="code" aria-label="Coupon" />
    <button type="submit">Apply</button>
    <p v-if="error" role="alert">{{ error }}</p>
  </form>
</template>
`,
  'resources/js/composables/useCart.ts': String.raw`import { computed, ref } from 'vue'
import { api } from '../lib/api'

export interface CartLine {
  id: number
  name: string
  price: number
  quantity: number
}

const lines = ref<CartLine[]>([])
const discount = ref(0)
const error = ref('')

export function useCart() {
  const sum = computed(() => lines.value.reduce((n, l) => n + l.price * l.quantity, 0))
  const total = computed(() => Math.round(sum.value * (1 - discount.value / 100)))

  async function applyCoupon(code: string) {
    error.value = ''
    try {
      const { percent } = await api.post('/cart/coupon', { code })
      discount.value = percent
    } catch {
      error.value = 'This coupon is not valid.'
    }
  }

  const remove = (id: number) => (lines.value = lines.value.filter((l) => l.id !== id))

  return { lines, total, error, applyCoupon, remove }
}
`,
  'tests/Feature/CartTest.php': String.raw`<?php

use Domain\Cart\Cart;
use Domain\Cart\CartException;
use Domain\Shop\Models\Coupon;
use Domain\Shop\Models\Product;

it('takes the coupon off the total', function () {
    $cart = new Cart();
    $cart->add(Product::factory()->create(['price' => 2000]));
    $cart->apply(Coupon::factory()->create(['percent' => 25]));

    expect($cart->total())->toBe(1500);
});

it('refuses an expired coupon', function () {
    (new Cart())->apply(Coupon::factory()->expired()->create());
})->throws(CartException::class);
`,
  'composer.json': String.raw`{
  "name": "demo/storefront",
  "require": {
    "php": "^8.4",
    "laravel/framework": "^12.0"
  }
}
`,
  'package.json': String.raw`{
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "vue": "^3.5.0"
  }
}
`,
}

const RESOURCES = ['products', 'categories', 'brands', 'customers', 'addresses', 'carts', 'coupons', 'orders', 'returns', 'reviews']
const ADMIN = ['users', 'roles', 'reports', 'exports', 'taxes', 'regions', 'shipping', 'warehouses', 'suppliers', 'pages']
const routes = (names) => names.map((name) => `Route::apiResource('${name}', ${controller(name)}::class);`)
const extra = (names, action) => names.map((name) => `Route::get('${name}/${action}', [${controller(name)}::class, '${action}']);`)
const controller = (name) => `${name[0].toUpperCase()}${name.slice(1)}Controller`

// The pull request changes a few lines of these files. This is what stands before each change and after the last one, so
// the files can be read whole. A gap is filled up with empty lines when it is shorter than the change's place asks for.
const AROUND = {
  'src/Domain/Billing/Actions/GenerateInvoice.php': [
    String.raw`<?php

namespace Domain\Billing\Actions;

use Domain\Accounts\Models\{Account, Subscription};
use Domain\Billing\{BillingRules, InvoiceException, Period};
use Domain\Billing\Models\Invoice;
use Domain\Billing\Usage\{InvoiceLine, UsageMeter};
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Support\Money;

final class GenerateInvoice
{
    public function __construct(private UsageMeter $usage, private BillingRules $rules) {}

    /** Bills one account for one period, in one transaction. */`,
    String.raw`            $invoice->update(['total' => $this->total($lines)]);

            return $invoice;
        });
    }

    /** What the account would pay, without writing anything. */
    public function preview(Account $account, Period $period): Money
    {
        $lines = $account->subscriptions
            ->map(fn (Subscription $sub) => InvoiceLine::forSubscription($sub, $period))
            ->merge($this->usage->linesFor($account, $period));

        return $this->total($lines);
    }

    /** An invoice that was called off does not count. */
    public function due(Account $account, Period $period): bool
    {
        return ! Invoice::query()
            ->where('account_id', $account->id)
            ->where('period_start', $period->start)
            ->where('status', '!=', 'void')
            ->exists();
    }

    /** Rounds once, at the end, so the lines and the total always agree. */`,
    `}`,
  ],
  'src/Domain/Billing/Models/Invoice.php': [
    String.raw`<?php

namespace Domain\Billing\Models;

use Domain\Billing\Enums\InvoiceStatus;
use Illuminate\Database\Eloquent\Model;

final class Invoice extends Model
{
    protected $guarded = [];
`,
    String.raw`
    public function lines()
    {
        return $this->hasMany(InvoiceLine::class);
    }
}`,
  ],
  'src/Domain/Billing/Enums/InvoiceStatus.php': [
    String.raw`<?php

namespace Domain\Billing\Enums;

enum InvoiceStatus: string
{`,
    `}`,
  ],
  'src/Presentation/Business/Controllers/InvoiceController.php': [
    String.raw`<?php

namespace Presentation\Business\Controllers;

use Domain\Billing\Models\Invoice;
use Domain\Billing\Repositories\InvoiceRepository;
use Illuminate\Http\StreamedResponse;
use Presentation\Business\Requests\Billing\{ExportInvoicesRequest, IndexInvoiceRequest};
use Presentation\Business\Resources\InvoiceResource;
use Support\Http\ResponseBuilder;

final class InvoiceController
{
    use ResolvesBusiness;

    public function __construct(
        private InvoiceRepository $invoices,
    ) {}

    /** The invoices of the business that is signed in. */`,
    String.raw`
    public function export(ExportInvoicesRequest $request): StreamedResponse
    {
        $invoices = $this->invoices->forBusiness($request->toFilter($this->business()));

        abort_unless($invoices->exists(), 404);

        return response()->streamDownload(
            fn () => $invoices->lazy()->each(fn (Invoice $invoice) => print $invoice->toCsv()),
            'invoices.csv',
        );
    }

    /** One invoice with its lines, or nothing when it belongs to someone else. */`,
    `}`,
  ],
  'routes/api.php': [
    [
      '<?php\n',
      String.raw`use Illuminate\Support\Facades\Route;`,
      String.raw`use Presentation\Business\Controllers\{InvoiceController, OrderController, UsageController};`,
      '',
      ...[...RESOURCES, ...ADMIN].map((name) => `use Presentation\\Api\\Controllers\\${controller(name)};`),
      '\n// What the shop itself asks for.',
      ...routes(RESOURCES),
      '\n// Searching has its own routes, so it can be cached for everyone.',
      ...extra(RESOURCES, 'search'),
      '\n// How many there are, for the counters on the front page.',
      ...extra(RESOURCES, 'count'),
      '\n// What the people who run the shop ask for.',
      "Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {",
      ...routes(ADMIN).map((line) => `    ${line}`),
      '\n    // Downloads, as a spreadsheet.',
      ...extra(ADMIN, 'export').map((line) => `    ${line}`),
      '});',
    ].join('\n'),
    '',
  ],
  'config/billing.php': ['<?php\n', ''],
  '.github/workflows/tests.yml': [
    `name: tests
on: [push, pull_request]
jobs:
  tests:
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8.4
        env:
          MYSQL_DATABASE: storefront
          MYSQL_ALLOW_EMPTY_PASSWORD: yes
        ports: ['3306:3306']
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: '8.4'
      - uses: pnpm/action-setup@v4
      - run: pnpm install --frozen-lockfile`,
    '',
  ],
}
const LANG = ['<?php\n\nreturn [', '];']

// The diff keeps its unchanged lines one space short. Every file here is indented by an even number of spaces.
const unchanged = (line) => (line.search(/\S|$/) % 2 ? ` ${line}` : line)

function newSide(patch) {
  const path = /^diff --git \S+ b\/(\S+)$/m.exec(patch)[1]
  const around = path.startsWith('lang/') ? LANG : (AROUND[path] ?? [])
  const lines = []
  const hunks = patch.split(/^(?=@@ )/m).slice(1)
  for (const [i, hunk] of hunks.entries()) {
    const start = Number(/^@@ -\S+ \+(\d+)/.exec(hunk)[1])
    if (around[i]) lines.push(...around[i].split('\n'))
    if (lines.length >= start) throw new Error(`The demo's ${path} has ${lines.length} lines before the change at line ${start}.`)
    while (lines.length < start - 1) lines.push('')
    for (const line of hunk.split('\n').slice(1))
      if (line && line[0] !== '-') lines.push(line[0] === '+' ? line.slice(1) : unchanged(line.slice(1)))
  }
  if (around[hunks.length]) lines.push(...around[hunks.length].split('\n'))
  return [path, `${lines.join('\n')}\n`]
}

const patches = DIFF.split(/^(?=diff --git )/m).filter(Boolean)
const changed = patches.filter((patch) => !/^deleted file/m.test(patch) && !/^diff --git \S+ \S+lock/m.test(patch)).map(newSide)

const README = `# Storefront

A small store built with Laravel and Vue: products, a cart, coupons and invoices.

## Start

    composer install && pnpm install
    php artisan migrate --seed
    composer dev

## Where things are

- \`src/Domain\` holds the rules: the cart, billing and usage.
- \`resources/js\` is what the customer sees.
- \`tests\` covers both.

> Prices are whole cents. Never use floats for money.
`

export const FILES = { 'README.md': README, ...SHOP, ...Object.fromEntries(changed) }

// GitHub turns Markdown into HTML, and the demo has no GitHub to ask.
export const MARKDOWN = {
  'README.md': `<h1>Storefront</h1>
<p>A small store built with Laravel and Vue: products, a cart, coupons and invoices.</p>
<h2>Start</h2>
<pre><code>composer install &amp;&amp; pnpm install
php artisan migrate --seed
composer dev</code></pre>
<h2>Where things are</h2>
<ul>
<li><code>src/Domain</code> holds the rules: the cart, billing and usage.</li>
<li><code>resources/js</code> is what the customer sees.</li>
<li><code>tests</code> covers both.</li>
</ul>
<blockquote><p>Prices are whole cents. Never use floats for money.</p></blockquote>`,
  'docs/billing/usage.md': `<h1>Usage-based billing</h1>
<p>Invoices include subscriptions and metered usage for the billing period.
Usage is recorded with <code>POST /business/usage</code> and priced from the plan's price book.</p>`,
}

export const LABELS = { feature: '1f6feb', bug: 'd73a4a', refactor: '8957e5', docs: '0b8f7d' }

const files = (...tests) => patches.filter((patch) => tests.some((test) => test.test(patch.slice(0, patch.indexOf('\n'))))).join('')

// The first one is the pull request the demo opens. The others are parts of the same change under other names.
export const PULLS = [
  {
    number: 482,
    title: TITLE,
    author: 'haythamasalama',
    branch: 'feat/usage-invoices',
    hoursAgo: 3,
    comments: 2,
    asked: true,
    labels: ['feature'],
    diff: DIFF,
  },
  {
    number: 479,
    title: 'fix(prices): follow the currency of the account',
    author: 'taylor',
    branch: 'fix/currency',
    hoursAgo: 5,
    comments: 1,
    asked: true,
    labels: ['bug'],
    diff: files(/lib\/money/, /InvoiceTable/, /config\/billing/),
  },
  {
    number: 476,
    title: 'feat(usage): show the usage of a period as a chart',
    author: 'kim-dev',
    branch: 'feat/usage-chart',
    hoursAgo: 21,
    comments: 4,
    checks: 'PENDING',
    labels: ['feature'],
    diff: files(/UsageChart/, /PeriodPicker/, /types\/billing/),
  },
  {
    number: 471,
    title: 'refactor(billing): one place for the states of an invoice',
    author: 'lee-park',
    branch: 'refactor/invoice-status',
    hoursAgo: 46,
    comments: 0,
    decision: 'APPROVED',
    merge: 'CLEAN',
    labels: ['refactor'],
    diff: files(/InvoiceStatus/, /StatusBadge/, /Models\/Invoice/),
  },
  {
    number: 468,
    title: 'docs(billing): explain how usage is billed',
    author: 'taylor',
    branch: 'docs/usage',
    hoursAgo: 72,
    comments: 0,
    decision: 'APPROVED',
    merge: 'CLEAN',
    labels: ['docs'],
    diff: files(/usage\.md/, /lang\/en/),
  },
]
