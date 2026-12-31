import { createApp } from 'vue'
import '../content/style.css'
import '../lib/ownPage.css'
import '../features/news/newsPage.css'
import '../features/story/story.css'
import NewsPage from '../features/news/NewsPage.vue'

createApp(NewsPage).mount('#app')
