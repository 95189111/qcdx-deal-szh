import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const userInfo = ref(null)
  try {
    const saved = localStorage.getItem('userInfo')
    if (saved) {
      userInfo.value = JSON.parse(saved)
    }
  } catch {
    // 本地记录无法读取时，按未登录处理
  }

  const isLoggedIn = () => {
    return userInfo.value
  }

  const setUserInfo = (info) => {
    if (info) {
      localStorage.setItem('userInfo', JSON.stringify(info))
    } else {
      localStorage.removeItem('userInfo')
    }
    userInfo.value = info
  }

  return {
    userInfo,
    isLoggedIn,
    setUserInfo
  }
})
