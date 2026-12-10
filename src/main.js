import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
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
    const [{ default: productMock, productListMock }, { default: userMock }, { default: Mock }] = await Promise.all([
      import('./mock/product'),
      import('./mock/user'),
      import('mockjs'),
    ])
    // 插件的查询串解析会把关键词里的 &、=、+ 当作分隔符，列表单独用标准 URL 解析。
    await createProdMockServer([...productMock.filter(route => route !== productListMock), ...userMock])
    Mock.mock(/^\/api\/products(?:\?.*)?$/, 'get', ({ url }) => {
      const query = Object.fromEntries(new URL(url, window.location.origin).searchParams)
      return productListMock.response({ query })
    })
  }

  app.mount('#app')
}

bootstrap()
