import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './assets/common.less'
import App from './App.vue'
import router from './router'
const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(ElementPlus)

// 生产环境的静态托管（Cloudflare 等）没有 mock 服务端，
// 因此把 mock 数据打包进前端，由 mockjs 在浏览器里拦截请求。
async function bootstrap() {
  if (import.meta.env.PROD) {
    const { createProdMockServer } = await import('vite-plugin-mock/client')
    const [{ default: productMock }, { default: userMock }] = await Promise.all([
      import('./mock/product'),
      import('./mock/user'),
    ])
    await createProdMockServer([...productMock, ...userMock])
  }

  app.mount('#app')
}

bootstrap()
