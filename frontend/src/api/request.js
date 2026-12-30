import axios from 'axios'
import { ElMessage } from 'element-plus'


export const USE_MOCK = true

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
        return primaryTimeUnits.reject(error)
    }
)

export default request