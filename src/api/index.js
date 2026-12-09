import axios from 'axios'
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

export const login = (data) => {
  return service({
    url: '/user/login',
    method: 'post',
    data,
  })
}
// 注册页面时调用，把用户填写的用户名，密码发给注册接口
export const register = (data) => {
  return service.post('/user/register', data)
}

// 获取首页轮播图数据
export const getBanners = () => {
  return service({
    url: '/product/banners',
    method: 'get',
  })
}

export const getLatestProducts = () => {
  return service({
    url: '/product/latest',
    method: 'get',
  })
}
