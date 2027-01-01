// Big names beside a drawing: scrolling moves from one to the next, and so does pointing at a name.
class Names {
  constructor(section) {
    this.section = section
    this.stage = section.querySelector('.story-stage')
    this.names = [...section.querySelectorAll('.names li')]
    this.shows = [...section.querySelectorAll('.show')]
    this.names.forEach((name, index) => {
      name.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && this.show((this.picked = index)))
      name.addEventListener('pointerleave', () => {
        this.picked = undefined
        this.draw()
      })
      name.addEventListener('click', () => {
        this.picked = undefined
        const { top, height } = this.section.getBoundingClientRect()
        scrollTo({ top: top + scrollY + ((index + 0.5) / this.names.length) * (height - innerHeight), behavior: 'instant' })
        this.draw()
      })
    })
    addEventListener('scroll', () => this.draw(), { passive: true })
    this.draw()
    // The first drawing plays when people get to it, not while they are still far above.
    new IntersectionObserver(([entry]) => section.classList.toggle('is-seen', entry.isIntersecting), {
      threshold: 0.6,
    }).observe(this.stage)
  }

  draw() {
    const { top, height } = this.section.getBoundingClientRect()
    if (this.picked !== undefined) return
    const at = Math.floor((-top / (height - innerHeight)) * this.names.length)
    this.show(Math.min(this.names.length - 1, Math.max(0, at)))
  }

  show(index) {
    if (this.shown === index) return
    this.shown = index
    this.stage.style.setProperty('--field', `var(--${this.names[index].dataset.field})`)
    this.names.forEach((name, i) => name.classList.toggle('is-now', i === index))
    this.shows.forEach((show, i) => {
      show.classList.toggle('is-now', i === index)
      show.classList.toggle('is-past', i < index)
    })
  }
}

for (const section of document.querySelectorAll('[data-names]')) new Names(section)
