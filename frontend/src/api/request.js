import axios from 'axios'
import { ElMessage } from 'element-plus'

// Switch to false when the real Spring Boot backend is ready
export const USE_MOCK = true

// Accept 200 (OK), 201 (Created), and 202 (Accepted)
export function isOkCode(code) {
  return [200, 201, 202].includes(code)
}

const request = axios.create({
  baseURL: 'http://localhost:8080/api',
  timeout: 5000,
})

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const msg = error.response?.data?.message || 'Network or server error'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

export default request