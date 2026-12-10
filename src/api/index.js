import axios from 'axios'
import { filterProducts } from './productCategories'
import { isPublishedId, readPublishedProduct, readPublishedProducts, savePublishedProduct } from './publishedProducts'
import { ElMessage } from 'element-plus'

const service = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

service.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res.code !== 200) {
      ElMessage.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res
  },
  (error) => {
    ElMessage.error('网络错误，请稍后重试')
    return Promise.reject(error)
  }
)

function reportAccountError(error) {
  ElMessage.error(error.message)
  throw error
}

export const login = async (data) => {
  if (data.username !== 'admin') {
    const { findLocalLogin } = await import('./localAccounts')
    const result = await findLocalLogin(data).catch(reportAccountError)
    if (result) return result
  }
  // 保留课堂管理员账号，以及当前 mock 服务中已有账号的登录方式。
  return service.post('/user/login', data)
}

export const register = async (data) => {
  const { registerLocalAccount } = await import('./localAccounts')
  return registerLocalAccount(data).catch(reportAccountError)
}

// 获取首页轮播图数据
export const getBanners = () => {
  return service({
    url: '/product/banners',
    method: 'get',
  })
}

export const getLatestProducts = async () => {
  const [result, published] = await Promise.all([service.get('/product/latest'), readPublishedProducts(4)])
  return { ...result, data: [...published, ...result.data].slice(0, 4) }
}

// 获取商品详情
export const getDetail = async (id) => {
  if (isPublishedId(id)) {
    return { code: 200, message: 'success', data: await readPublishedProduct(id) }
  }
  return service.get(`/product/${encodeURIComponent(id)}`)
}

// 发布商品
export const publish = async ({ images, seller, ...fields }) => {
  // 图片是浏览器选择的本地文件，仅将商品字段送到课堂接口校验。
  const result = await service.post('/product/publish', fields)
  try {
    const id = await savePublishedProduct(fields, images, seller)
    return { ...result, data: { id } }
  } catch (error) {
    ElMessage.error('商品未保存，请检查浏览器存储空间后重试')
    throw error
  }
}

// 获取商品列表（query 中可携带 category、keyword）
export const getList = async (query) => {
  const [result, published] = await Promise.all([
    service.get('/products', { params: query }),
    readPublishedProducts(),
  ])
  return { ...result, data: [...filterProducts(published, query), ...result.data] }
}
