
export type Role = 'student' | 'staff' | 'admin' | 'ngo'

export type Category =
  | 'All'
  | 'Breakfast'
  | 'Meals'
  | 'Rice'
  | 'Snacks'
  | 'Drinks'

export type OrderStatus =
  | 'placed'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'cancelled'

export interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  category: Exclude<Category, 'All'>
  image: string
  available: boolean
  popular?: boolean
}

export interface CartItem {
  item: MenuItem
  quantity: number
}

export interface PickupSlot {
  time: string
  used: number
  capacity: number
}

export interface Order {
  id: string
  backendOrderId: number
  items: CartItem[]
  total: number
  slot: string
  status: OrderStatus
  counter: string
  createdAt: string
}

// Backend menu response
export interface ApiMenuItem {
  id: number
  name: string
  description: string | null
  price: string
  category: string
  stock_quantity: number
  is_available: boolean
}

// Backend order statuses
export type ApiOrderStatus =
  | 'placed'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'cancelled'

// Backend user roles
export type ApiUserRole = 'student' | 'staff' | 'ngo'

// Backend user response
export interface ApiUser {
  id: number
  name: string
  email: string
  role: ApiUserRole
  is_approved: boolean
}

// Login response
export interface LoginResponse {
  access_token: string
  token_type: string
  user: ApiUser
}
export interface ApiSurplusFood {
  id: number
  staff_id: number
  food_name: string
  description: string | null
  quantity: number
  expiry_time: string
  status: string
  created_at: string
}
export interface ApiFoodClaim {
  id: number
  surplus_food_id: number
  ngo_id: number
  quantity: number
  claimed_at: string
}

export interface FoodClaimRequest {
  quantity: number
}
export interface ApiDemandPrediction {
  menu_item_id: number
  food_name: string
  total_orders: number
  average_daily_demand: number
  predicted_demand: number
  actual_demand: number
  prediction_accuracy: number | null
  recommendation: string
}