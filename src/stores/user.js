import { defineStore } from 'pinia'
import { onScopeDispose, ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  function readUserInfo() {
    try {
      return JSON.parse(localStorage.getItem('userInfo'))
    } catch {
      return null
    }
  }
  const userInfo = ref(readUserInfo())
  const syncSession = (event) => {
    if (event.storageArea === localStorage && (event.key === 'userInfo' || event.key === null)) {
      userInfo.value = readUserInfo()
    }
  }
  window.addEventListener('storage', syncSession)
  onScopeDispose(() => window.removeEventListener('storage', syncSession))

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
