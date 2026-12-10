import axios from 'axios'
import { filterProducts } from './productCategories'
import {
  isPublishedId, readPublishedProduct, readPublishedProducts, requireMarketAccount, savePublishedProduct,
  savePurchases, withSaleStatus,
} from './publishedProducts'
import { ElMessage } from 'element-plus'
export { deleteMyPurchase, deletePublishedProduct, isMyListing, readMyListings, readMyPurchases, returnPurchase, returnReasons } from './publishedProducts'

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
  const featured = result.data.filter(item => item.featuredOnHome)
  const remaining = result.data.filter(item => !item.featuredOnHome)
  const latest = [...published.slice(0, 4 - featured.length), ...featured, ...remaining].slice(0, 4)
  return { ...result, data: await withSaleStatus(latest) }
}

// 获取商品详情
export const getDetail = async (id) => {
  const result = isPublishedId(id)
    ? { code: 200, message: 'success', data: await readPublishedProduct(id) }
    : await service.get(`/product/${encodeURIComponent(id)}`)
  if (!result.data) return result
  const [product] = await withSaleStatus([result.data])
  return { ...result, data: product }
}

// 发布商品
export const publish = async ({ images, seller, ...fields }) => {
  try {
    requireMarketAccount(seller, '发布商品')
  } catch (error) {
    return reportAccountError(error)
  }
  // 图片是浏览器选择的本地文件，仅将商品字段送到课堂接口校验。
  const result = await service.post('/product/publish', fields)
  try {
    const id = await savePublishedProduct(fields, images, seller)
    return { ...result, data: { id } }
  } catch (error) {
    ElMessage.error(error instanceof DOMException ? '商品未保存，请检查浏览器存储空间后重试' : error.message)
    throw error
  }
}

// 获取商品列表（query 中可携带 category、keyword）
export const getList = async (query) => {
  const [result, published] = await Promise.all([
    service.get('/products', { params: query }),
    readPublishedProducts(),
  ])
  return { ...result, data: await withSaleStatus([...filterProducts(published, query), ...result.data]) }
}

// 商品价款和卖家以接口或本地发布记录为准，购物车仅提供商品编号、数量及原先显示的价格。
export async function buyProducts(user, rows) {
  if (!user) throw new Error('请先登录后购买')
  if (!Array.isArray(rows) || !rows.length) throw new Error('请选择要购买的商品')
  const builtInProducts = rows.some(row => !isPublishedId(row.product?.id))
    ? (await service.get('/products')).data : []
  return savePurchases(user, rows, builtInProducts)
}
