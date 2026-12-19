
import type {
  ApiMenuItem,
  ApiUser,
  LoginResponse,
  ApiSurplusFood,
  ApiFoodClaim,
  FoodClaimRequest,
  ApiDemandPrediction
} from '../types'

const API_URL = (import.meta as ImportMeta & {
  env: { VITE_API_URL?: string }
}).env.VITE_API_URL || 'http://127.0.0.1:8000'

export interface ApiOrderItem {
  id: number
  menu_item_id: number
  quantity: number
  unit_price: string
}

export interface ApiOrder {
  id: number
  student_id: number
  total_amount: string
  status: 'placed' | 'preparing' | 'ready' | 'collected' | 'cancelled'
  payment_status: string
  created_at: string
  items: ApiOrderItem[]
}

export interface CreateOrderRequest {
  items: {
    menu_item_id: number
    quantity: number
  }[]
}

export interface ApiStaffFoodClaim {
  id: number
  surplus_food_id: number
  food_name: string
  ngo_id: number
  ngo_name: string
  ngo_email: string
  quantity: number
  claimed_at: string
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('smartcanteen_token')
  const headers = new Headers(options.headers)

  if (options.body) {
    headers.set('Content-Type', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(
      error?.detail || `Request failed: ${response.status}`
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export async function login(
  email: string,
  password: string
): Promise<LoginResponse> {
  const result = await apiRequest<LoginResponse>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }
  )

  localStorage.setItem('smartcanteen_token', result.access_token)
  return result
}

export async function getCurrentUser(): Promise<ApiUser> {
  return apiRequest<ApiUser>('/api/auth/me')
}

export function logout(): void {
  localStorage.removeItem('smartcanteen_token')
}

export async function getMenu(): Promise<ApiMenuItem[]> {
  return apiRequest<ApiMenuItem[]>('/api/menu/')
}

// Create an order in the backend
export async function createOrder(
  order: CreateOrderRequest
): Promise<ApiOrder> {
  return apiRequest<ApiOrder>(
    '/api/orders/',
    {
      method: 'POST',
      body: JSON.stringify(order)
    }
  )
}

// Get logged-in student's orders
export async function getMyOrders(): Promise<ApiOrder[]> {
  return apiRequest<ApiOrder[]>('/api/orders/')
}

export async function getAllOrders(): Promise<ApiOrder[]> {
  return apiRequest<ApiOrder[]>('/api/orders/staff')
}

// Complete mock payment
export async function payForOrder(
  orderId: number
): Promise<ApiOrder> {
  return apiRequest<ApiOrder>(
    `/api/orders/${orderId}/pay`,
    {
      method: 'POST'
    }
  )
}

export async function updateOrderStatus(
  orderId: number,
  status: 'preparing' | 'ready' | 'collected' | 'cancelled'
): Promise<ApiOrder> {
  return apiRequest<ApiOrder>(`/api/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  })
}

export async function updateMenuItem(
  itemId: number,
  isAvailable: boolean
): Promise<ApiMenuItem> {
  return apiRequest<ApiMenuItem>(`/api/menu/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({
      is_available: isAvailable
    })
  })
}

export function connectOrderWebSocket(
  onMessage: (data: any) => void,
  onError?: () => void
): WebSocket {
  const token = localStorage.getItem('smartcanteen_token')

  const socket = new WebSocket(
    `${API_URL.replace(/^http/, 'ws')}/ws/orders?token=${encodeURIComponent(token ?? '')}`
  )

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      onMessage(data)
    } catch {
      console.error('Invalid WebSocket message')
    }
  }

  socket.onerror = () => {
    onError?.()
  }

  return socket
}

export async function getAvailableSurplus(): Promise<ApiSurplusFood[]> {
  return apiRequest<ApiSurplusFood[]>('/api/surplus/')
}

export async function claimSurplus(
  surplusId: number,
  quantity: number
): Promise<ApiFoodClaim> {
  const body: FoodClaimRequest = { quantity }

  return apiRequest<ApiFoodClaim>(`/api/claims/${surplusId}`, {
    method: 'POST',
    body: JSON.stringify(body)
  })
}

export async function getMyClaims(): Promise<ApiFoodClaim[]> {
  return apiRequest<ApiFoodClaim[]>('/api/claims/my')
}

export async function getAllClaims(): Promise<ApiStaffFoodClaim[]> {
  return apiRequest<ApiStaffFoodClaim[]>('/api/claims/')
}

export async function createSurplus(data: {
  food_name: string
  description: string | null
  quantity: number
  expiry_time: string
}): Promise<ApiSurplusFood> {
  return apiRequest<ApiSurplusFood>('/api/surplus/', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export async function getDemandPredictions(): Promise<ApiDemandPrediction[]> {
  return apiRequest<ApiDemandPrediction[]>('/api/demand/predictions')
}

// Get NGOs waiting for staff approval
export async function getPendingNgos(): Promise<ApiUser[]> {
  return apiRequest<ApiUser[]>('/api/auth/ngo/pending')
}

// Approve an NGO account
export async function approveNgo(userId: number): Promise<ApiUser> {
  return apiRequest<ApiUser>(`/api/auth/ngo/${userId}/approve`, {
    method: 'POST'
  })
}
export async function registerAccount(
  name: string,
  email: string,
  password: string,
  role: 'student' | 'ngo'
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name,
      email,
      password,
      role
    })
  })
}