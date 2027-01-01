import { describe, expect, it } from 'vitest'
import { codeText, nameSpots, namesInLine } from '../src/symbols'

const spots = (filename: string, code: string, name: string) =>
  nameSpots(code.split('\n'), filename, name).map((s) => `${s.line}:${s.col} ${s.kind}`)
const names = (filename: string, code: string) => {
  const lines = code.split('\n')
  const file = codeText(lines, filename)
  return file ? lines.flatMap((_, i) => namesInLine(file, i).map((n) => n.name)) : []
}

describe('nameSpots', () => {
  it('tells a definition, a call and an import apart in PHP', () => {
    const code = `<?php
use App\\Models\\Coupon;
final class Cart
{
    // apply() is described here
    public function apply(Coupon $coupon): self
    {
        $apply = "apply()";
        return $this->reapply()->apply($coupon);
    }
}`
    expect(spots('Cart.php', code, 'apply')).toEqual(['6:20 definition', '9:33 use'])
    expect(spots('Cart.php', code, 'Coupon')).toEqual(['6:26 use'])
    expect(spots('Cart.php', code, 'Cart')).toEqual(['3:12 definition'])
  })

  it('counts a trait taken in by a class, but not a path that only passes through the name', () => {
    expect(spots('Cart.php', 'use App\\HasTotals;\nclass Cart {\n    use HasTotals;\n}\nnew \\Cart\\Item();', 'HasTotals')).toEqual([
      '3:8 use',
    ])
    expect(spots('a.php', 'new \\Cart\\Item();', 'Cart')).toEqual([])
  })

  it('knows the ways JavaScript defines a function', () => {
    for (const code of [
      'export function total(cart) {',
      'export default async function total() {',
      'function* total() {',
      'const total = (cart) => cart.sum',
      'const total = async cart => {',
      'export const total: Sum = (a: number, b = f(1)): number => {',
      'const total = function () {',
      'const total = (',
      '  total() {',
      '  async total(cart: Cart, by = sum(1)): Promise<number> {',
      '  private total(',
      '  total: function () {',
      '  static total = () => {',
    ])
      expect(spots('a.ts', code, 'total')[0], code).toMatch(/definition$/)
    for (const code of [
      'total(cart)',
      'if (total(cart)) {',
      'await total(() => {',
      'return total<Cart>(',
      'cart.total?.()',
      'x = [total(1), 2]',
    ])
      expect(spots('a.ts', code, 'total')[0], code).toMatch(/use$/)
    for (const code of ['const total = 3 // total()', 'let sum = total', '{ total: 1 }', "'total()'", '/* total() */'])
      expect(spots('a.ts', '  ' + code, 'total'), code).toEqual([])
  })

  it('keeps a constant that may hold a function apart', () => {
    expect(spots('store.ts', "export const useCart = defineStore('cart', {})\nuseCart()", 'useCart')).toEqual(['1:13 perhaps', '2:0 use'])
  })

  it('leaves out imports that run over several lines', () => {
    expect(spots('a.ts', "import {\n  Cart,\n  total,\n} from './cart'\nnew Cart()", 'Cart')).toEqual(['5:4 use'])
    expect(spots('a.py', 'from cart import (\n    Cart,\n)\nCart()', 'Cart')).toEqual(['4:0 use'])
  })

  it('reads code inside a template string, and nothing else of it', () => {
    expect(spots('a.ts', 'const a = `total() ${total({ a: 1 })} total()\ntotal()`\ntotal()', 'total')).toEqual(['1:21 use', '3:0 use'])
  })

  it('knows other languages', () => {
    expect(
      spots('a.py', 'class Cart:\n    """total() in words"""\n    def total(self):  # total()\n        return self.total()', 'total'),
    ).toEqual(['3:8 definition', '4:20 use'])
    expect(spots('a.go', 'func (c *Cart) Total() int {\n\treturn c.Total()\n}', 'Total')).toEqual(['1:15 definition', '2:10 use'])
    expect(spots('A.java', 'public int total(List<Item> items) {\n    return total(items);\n}', 'total')).toEqual([
      '1:11 definition',
      '2:11 use',
    ])
    expect(spots('a.rs', "fn total<'a>(c: &'a Cart) -> u32 {\n    total(c)", 'total')).toEqual(['1:3 definition', '2:4 use'])
    expect(spots('a.rb', 'def total\n  cart.total\nend', 'total')).toEqual(['1:4 definition', '2:7 use'])
    expect(spots('a.kt', 'fun Cart.total(): Int = total(this)', 'total')).toEqual(['1:9 definition', '1:24 use'])
  })

  it('reads the script, the tags and the handlers of a component', () => {
    const code = `<script setup lang="ts">
import CartRow from './CartRow.vue'
const apply = () => save()
</script>
<template>
  <p>Don't apply this CartRow</p>
  <!-- <CartRow /> -->
  <CartRow @click="apply" :total="total(1)" />
</template>`
    expect(spots('Cart.vue', code, 'apply')).toEqual(['3:6 definition', '8:19 use'])
    expect(spots('Cart.vue', code, 'CartRow')).toEqual(['8:3 use'])
    expect(spots('Cart.vue', code, 'total')).toEqual(['8:34 use'])
    expect(spots('Cart.tsx', '<Row onClick={apply} />', 'apply')).toEqual(['1:14 use'])
  })

  it('has nothing to say about files without functions', () => {
    expect(spots('README.md', 'call apply()', 'apply')).toEqual([])
  })
})

describe('namesInLine', () => {
  it('offers functions and classes, and not keywords, variables or words in a string', () => {
    expect(names('Cart.php', '<?php\nuse App\\Models\\Coupon;\nif ($this->total() > array(1)) { $total = Cart::MAX; $run(); }')).toEqual([
      'Coupon',
      'total',
      'Cart',
    ])
    expect(names('a.ts', "import { total, type Cart } from './cart'\nconst sum = (a) => total(a, 'apply()')\nconst n = 3")).toEqual([
      'total',
      'Cart',
      'sum',
      'total',
    ])
    expect(names('a.go', 'func (c *Cart) Total() int {')).toEqual(['Cart', 'Total'])
    expect(names('a.md', 'total()')).toEqual([])
  })
})
