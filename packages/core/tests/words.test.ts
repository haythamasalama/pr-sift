import { describe, expect, it } from 'vitest'
import { changedWords, parsePatch } from '../src'

/** Every changed line, with what is coloured in it between brackets. */
function marked(...lines: string[]) {
  const rows = parsePatch(['@@ -1 +1 @@', ...lines].join('\n'))
  const words = changedWords(rows)
  return rows.slice(1).map((row, i) => {
    let out = ''
    let col = 0
    for (const { from, to } of words.get(i + 1) ?? []) {
      out += `${row.text.slice(col, from)}[${row.text.slice(from, to)}]`
      col = to
    }
    return out + row.text.slice(col)
  })
}

describe('changedWords', () => {
  it('finds each word that changed in a long line', () => {
    expect(
      marked(
        '-in whole MB and how many files a list sends, forms take',
        '+in whole MB, how many files a list sends and if it is paid, forms take',
      ),
    ).toEqual([
      'in whole MB [and] how many files a list sends, forms take',
      'in whole MB[,] how many files a list sends [and if it is paid], forms take',
    ])
  })

  it('takes a name as one word', () => {
    expect(marked('-$this->linesFor($account)', '+$this->billableLinesFor($account)')).toEqual([
      '$this->[linesFor]($account)',
      '$this->[billableLinesFor]($account)',
    ])
  })

  it('reads Arabic beside code', () => {
    expect(marked("-'paid' => 'تم الدفع بنجاح',", "+'paid' => 'تم استلام الدفعة بنجاح',")).toEqual([
      "'paid' => 'تم [الدفع] بنجاح',",
      "'paid' => 'تم [استلام الدفعة] بنجاح',",
    ])
  })

  it('leaves a line that was written anew in one colour', () => {
    expect(marked("-Log::info('invoice created');", '+event(new InvoiceIssued($account, $total));')).toEqual([
      "Log::info('invoice created');",
      'event(new InvoiceIssued($account, $total));',
    ])
  })

  it('compares a line with the one it became, not with the one across from it', () => {
    expect(marked('-const total = sum(lines)', '+// Without tax', '+const total = sum(taxed)')).toEqual([
      'const total = sum([lines])',
      '// Without tax',
      'const total = sum([taxed])',
    ])
  })

  it('colours only the spaces when nothing else changed', () => {
    expect(marked('-  run()', '+    run()')).toEqual(['  run()', '  [  ]run()'])
    expect(marked('-run() ', '+run()')).toEqual(['run()[ ]', 'run()'])
  })

  it('says nothing about lines that were only added or only removed', () => {
    expect(changedWords(parsePatch('@@ -1,2 +1,2 @@\n-gone\n same\n+new')).size).toBe(0)
  })

  it('stays quick on a block of many lines and on a very long line', () => {
    const many = Array.from({ length: 400 }, (_, i) => `const value${i} = read(${i})`)
    const long = 'a b c d e f g h '.repeat(1500)
    const started = performance.now()
    marked(...many.map((line) => `-${line}`), ...many.map((line) => `+${line}!`))
    expect(marked(`-${long}x`, `+y${long}`)).toHaveLength(2)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})
