import type { ApiOrder, ApiStaffFoodClaim } from './utils/api'
import { createContext, useContext, useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bell, Check, ChevronLeft, Clock3, Coffee, CookingPot,
  CreditCard, Home, LayoutDashboard, Menu as MenuIcon, Minus,
  PackageCheck, Plus, QrCode, ReceiptText, Search, Settings2,
  ShoppingBag, Sparkles, Users, UtensilsCrossed, X
} from 'lucide-react'

import { initialSlots, menu as initialMenu } from './data'
import type {
  CartItem,
  Category,
  MenuItem,
  Order,
  OrderStatus,
  PickupSlot,
  Role,
  ApiSurplusFood,
  ApiFoodClaim,
  ApiDemandPrediction,
  ApiUser
} from './types'

import { remainingCapacity, slotState } from './utils/scheduling'
import {
  createOrder,
  getCurrentUser,
  getMenu,
  getAllOrders,
  getAllClaims,
  getMyOrders,
  updateOrderStatus,
  updateMenuItem,
  connectOrderWebSocket,
  login as apiLogin,
  registerAccount,
  logout as apiLogout,
  payForOrder,
  getAvailableSurplus,
  claimSurplus,
  getMyClaims,
  createSurplus,
  getDemandPredictions,
  getPendingNgos,
  approveNgo
} from './utils/api'
import { mapApiMenuItem } from './utils/menuMapper'

type AppState = {
  role: Role
  setRole: (role: Role) => void
  cart: CartItem[]
  add: (item: MenuItem) => void
  changeQty: (id: string, delta: number) => void
  slots: PickupSlot[]
  order?: Order
  placeOrder: (slot: string) => Promise<void>
  updateOrder: (status: OrderStatus) => void
  menu: MenuItem[]
  toggleAvailability: (id: string) => void
  menuLoading: boolean
  menuError: string
  setAuthenticated: (value: boolean) => void
}

const CanteenContext = createContext<AppState | null>(null)

const useCanteen = () => {
  const state = useContext(CanteenContext)
  if (!state) throw new Error('Missing provider')
  return state
}

const money = (value: number) => `₹${value}`

function App() {
  const [role, setRole] = useState<Role>('student')
  const [authenticated, setAuthenticated] = useState(false)
  const [authChecking, setAuthChecking] = useState(true)
  const [cart, setCart] = useState<CartItem[]>([])
  const [slots, setSlots] = useState(initialSlots)
  const [menu, setMenu] = useState<MenuItem[]>(initialMenu)
  const [order, setOrder] = useState<Order>()

  const [menuLoading, setMenuLoading] = useState(true)
  const [menuError, setMenuError] = useState('')

  // Restore the login session when the app starts or the page is refreshed.
  useEffect(() => {
    let active = true

    async function restoreSession() {
      const token = localStorage.getItem('smartcanteen_token')

      if (!token) {
        if (active) setAuthChecking(false)
        return
      }

      try {
        const user = await getCurrentUser()
        if (active) {
          setRole(user.role)
          setAuthenticated(true)
        }
      } catch {
        apiLogout()
        if (active) {
          setAuthenticated(false)
          setRole('student')
        }
      } finally {
        if (active) setAuthChecking(false)
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [])

  // Load menu items from the backend database
  useEffect(() => {
    let active = true

    async function loadMenu() {
      try {
        setMenuLoading(true)
        setMenuError('')

        const apiMenu = await getMenu()

        if (active) {
          setMenu(apiMenu.map(mapApiMenuItem))
        }
      } catch (error) {
        if (active) {
          setMenuError(
            error instanceof Error
              ? error.message
              : 'Could not connect to the menu service.'
          )

          // Keep the original menu available if the backend is unavailable
          setMenu(initialMenu)
        }
      } finally {
        if (active) {
          setMenuLoading(false)
        }
      }
    }

    loadMenu()

    return () => {
      active = false
    }
  }, [])

  const add = (item: MenuItem) => {
    setCart(items =>
      items.some(x => x.item.id === item.id)
        ? items.map(x =>
            x.item.id === item.id
              ? { ...x, quantity: x.quantity + 1 }
              : x
          )
        : [...items, { item, quantity: 1 }]
    )
  }

  const changeQty = (id: string, delta: number) =>
    setCart(items =>
      items.flatMap(x =>
        x.item.id !== id
          ? [x]
          : x.quantity + delta > 0
            ? [{ ...x, quantity: x.quantity + delta }]
            : []
      )
    )

  const placeOrder = async (slot: string): Promise<void> => {
    if (!cart.length) {
      throw new Error('Your cart is empty.')
    }

    // Send numeric menu IDs and quantities to the backend.
    const result = await createOrder({
      items: cart.map(entry => ({
        menu_item_id: Number(entry.item.id),
        quantity: entry.quantity
      }))
    })

    const total = Number(result.total_amount)
    const uiStatus: OrderStatus = result.status

    setOrder({
      id: `SC-${result.id}`,
      backendOrderId: result.id,
      items: cart,
      total: Number.isFinite(total) ? total : 0,
      slot,
      status: uiStatus,
      counter: 'Counter 2',
      createdAt: new Date(result.created_at).toLocaleString()
    })

    setSlots(all =>
      all.map(s =>
        s.time === slot
          ? { ...s, used: s.used + 1 }
          : s
      )
    )

    setCart([])
  }

  const updateOrder = (status: OrderStatus) =>
    setOrder(current =>
      current ? { ...current, status } : current
    )

  const toggleAvailability = async (id: string) => {
  const item = menu.find(item => item.id === id)

  if (!item) return

  try {
    const updated = await updateMenuItem(
      Number(id),
      !item.available
    )

    setMenu(all =>
      all.map(menuItem =>
        menuItem.id === id
          ? { ...menuItem, available: updated.is_available }
          : menuItem
      )
    )
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : 'Could not update menu availability.'
    )
  }
}

  return (
    <CanteenContext.Provider
      value={{
        role,
        setRole,
        cart,
        add,
        changeQty,
        slots,
        order,
        placeOrder,
        updateOrder,
        menu,
        toggleAvailability,
        menuLoading,
        menuError,
        setAuthenticated
      }}
    >
      {authChecking ? (
        <div className="page"><p>Checking your login session...</p></div>
      ) : authenticated ? (
        <Routes>
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/*" element={<Shell />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}
    </CanteenContext.Provider>
  )
}

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <UtensilsCrossed size={18} />
      </div>
      <span>Smart<span>Canteen</span></span>
    </div>
  )
}

function Login() {
  const navigate = useNavigate()
  const { setRole, setAuthenticated } = useCanteen()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }

    try {
      setLoading(true)
      setError('')

      const result = await apiLogin(email.trim(), password)
      setRole(result.user.role)
      setAuthenticated(true)
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Login failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <Brand />
        <div>
          <p className="eyebrow">COLLEGE CANTEEN, BETTER FLOW</p>
          <h1>Lunch on your schedule.</h1>
          <p>Order before you arrive. Pick up when it’s ready.</p>
        </div>
        <div className="visual-stat">
          <Clock3 />
          <span><b>12 mins</b> saved on average during lunch rush</span>
        </div>
      </section>

      <section className="login-form">
        <div className="form-box">
          <div className="mobile-brand"><Brand /></div>
          <p className="eyebrow">SMARTCANTEEN ACCESS</p>
          <h2>Welcome back</h2>
          <p className="muted">
            Sign in with your registered account.
          </p>

          <label>
            Email
            <input
              type="email"
              placeholder="you@college.edu"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={loading}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={loading}
              onKeyDown={e => {
                if (e.key === 'Enter') handleLogin()
              }}
            />
          </label>

          {error && (
            <p role="alert" className="muted">{error}</p>
          )}

          <button
            className="primary full"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="form-foot">
            NGO accounts can sign in after staff approval.
          </p>
          <p className="form-foot">
            New to SmartCanteen? <NavLink to="/register">Create an account</NavLink>
          </p>
        </div>
      </section>
    </main>
  )
}
function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'student' | 'ngo'>('student')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in all fields.')
      return
    }
    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')
      await registerAccount(name.trim(), email.trim(), password, role)
      if (role === 'ngo') {
        setSuccess('NGO registration submitted. Your account is waiting for staff approval. You can sign in after approval.')
      } else {
        setSuccess('Student account created successfully. You can now sign in.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <Brand />
        <div>
          <p className="eyebrow">JOIN SMARTCANTEEN</p>
          <h1>Good food, better flow.</h1>
          <p>Create an account to access canteen services or food rescue.</p>
        </div>
        <div className="visual-stat">
          <Users />
          <span><b>One platform</b> for students and food rescue partners</span>
        </div>
      </section>

      <section className="login-form">
        <div className="form-box">
          <div className="mobile-brand"><Brand /></div>
          <p className="eyebrow">SMARTCANTEEN ACCESS</p>
          <h2>Create account</h2>
          <p className="muted">Register as a student or an NGO.</p>

          <label>
            Full name / NGO name
            <input type="text" placeholder="Enter your name" value={name} onChange={e => setName(e.target.value)} disabled={loading} />
          </label>

          <label>
            Email
            <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} disabled={loading} />
          </label>

          <label>
            Password
            <input type="password" placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} disabled={loading} />
          </label>

          <label>
            Account type
            <select value={role} onChange={e => setRole(e.target.value as 'student' | 'ngo')} disabled={loading}>
              <option value="student">Student</option>
              <option value="ngo">NGO</option>
            </select>
          </label>

          {error && <p role="alert" className="muted">{error}</p>}
          {success && <p role="status" className="muted">{success}</p>}

          <button className="primary full" onClick={handleRegister} disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>

          <p className="form-foot">
            Already registered? <NavLink to="/login">Sign in</NavLink>
          </p>
          <p className="form-foot">NGO accounts require staff approval before sign-in.</p>
        </div>
      </section>
    </main>
  )
}

function Shell()
 {
  const { role, cart } = useCanteen()
  const location = useLocation()

  if (role === 'staff') return <StaffShell />
  if (role === 'admin') return <AdminShell />
  if (role === 'ngo') return <NGOShell />

  const cartCount = cart.reduce((n, x) => n + x.quantity, 0)

  const nav = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/menu', label: 'Menu', icon: UtensilsCrossed },
    { to: '/orders', label: 'Orders', icon: ReceiptText },
    { to: '/profile', label: 'Profile', icon: Users }
  ]

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />

        <nav>
          {nav.map(({ to, label }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="top-actions">
          <button className="icon-button">
            <Bell size={19} />
          </button>

          <NavLink to="/cart" className="cart-link">
            <ShoppingBag size={19} />
            <span>Cart</span>
            {cartCount > 0 && <b>{cartCount}</b>}
          </NavLink>
        </div>
      </header>

      <main className="page">
        <Routes>
          <Route path="/" element={<StudentHome />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/pickup" element={<PickupPage />} />
          <Route path="/confirmed" element={<Confirmation />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/track" element={<TrackOrder />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

      </main>

      <nav className="bottom-nav">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}

        <NavLink to="/cart">
          <ShoppingBag size={19} />
          <span>Cart</span>
          {cartCount > 0 && <i>{cartCount}</i>}
        </NavLink>
      </nav>

    </div>
  )
}

function StudentHome() {
  const { menu, order, add } = useCanteen()
  const navigate = useNavigate()

  return (
    <>
      <section className="home-greeting">
        <div>
          <p className="eyebrow">SUNDAY, SEPTEMBER 7</p>
          <h1>Good afternoon, Anu</h1>
          <p>What’s for lunch?</p>
        </div>
        <button className="primary" onClick={() => navigate('/menu')}>
          Browse menu
          <ChevronLeft className="flip" size={17} />
        </button>
      </section>

      <section className="status-strip">
        <Status icon={<CookingPot />} title="Canteen status" value="Open" note="Closes at 4:30 PM" />
        <Status icon={<Users />} title="Current crowd" value="Moderate" note="About 8–12 min wait" accent="amber" />
        <Status icon={<Clock3 />} title="Next pickup" value="12:40 PM" note="4 slots remaining" />
      </section>

      {order && (
        <section className="active-order">
          <div className="order-pulse"><PackageCheck /></div>
          <div>
            <p className="eyebrow">ACTIVE ORDER · {order.id}</p>
            <h3>
              {order.status === 'ready'
                ? 'Ready for pickup at Counter 2'
                : `Your order is ${order.status}`}
            </h3>
            <p>Pickup window {order.slot} – {addMinutes(order.slot)}</p>
          </div>
          <button
            className="secondary"
            onClick={() => navigate('/orders/track')}
          >
            Track order
          </button>
        </section>
      )}

      <SectionHeading
        title="Popular right now"
        link="See full menu"
        onClick={() => navigate('/menu')}
      />

      <div className="food-row">
        {menu.filter(item => item.popular).map(item => (
          <MiniFoodCard
            key={item.id}
            item={item}
            onAdd={() => add(item)}
          />
        ))}
      </div>

      <section className="promise">
        <div>
          <Sparkles size={20} />
          <div>
            <strong>Skip the lunch-hour queue</strong>
            <p>
              Reserve a pickup window, and we’ll prepare your order for that time.
            </p>
          </div>
        </div>
        <button onClick={() => navigate('/menu')}>How it works</button>
      </section>
    </>
  )
}

function Status({
  icon, title, value, note, accent = ''
}: {
  icon: React.ReactNode
  title: string
  value: string
  note: string
  accent?: string
}) {
  return (
    <div className={`status ${accent}`}>
      <div className="status-icon">{icon}</div>
      <div>
        <span>{title}</span>
        <b>{value}</b>
        <small>{note}</small>
      </div>
    </div>
  )
}

function SectionHeading({
  title, link, onClick
}: {
  title: string
  link?: string
  onClick?: () => void
}) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {link && (
        <button onClick={onClick}>
          {link}
          <ChevronLeft className="flip" size={15} />
        </button>
      )}
    </div>
  )
}

function MiniFoodCard({
  item, onAdd
}: {
  item: MenuItem
  onAdd: () => void
}) {
  return (
    <article className="mini-food">
      <img src={item.image} alt="" />
      <div>
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div>
          <b>{money(item.price)}</b>
          <button onClick={onAdd} aria-label={`Add ${item.name}`}>
            <Plus size={17} />
          </button>
        </div>
      </div>
    </article>
  )
}

function MenuPage() {
  const {
    menu, add, cart, menuLoading, menuError
  } = useCanteen()

  const navigate = useNavigate()
  const [category, setCategory] = useState<Category>('All')
  const [query, setQuery] = useState('')

  const display = menu.filter(item =>
    (category === 'All' || item.category === category) &&
    item.name.toLowerCase().includes(query.toLowerCase())
  )

  const count = cart.reduce((sum, entry) => sum + entry.quantity, 0)

  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">ORDER AHEAD</p>
          <h1>Today’s menu</h1>
          <p>Freshly prepared at the main canteen.</p>
        </div>
      </div>

      {menuLoading && (
        <p className="muted">Loading menu from the server...</p>
      )}

      {menuError && (
        <p className="muted">
          Could not load the server menu: {menuError}. Showing the demo menu instead.
        </p>
      )}

      <div className="menu-tools">
        <div className="search">
          <Search size={18} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search dishes"
          />
        </div>

        <div className="category-tabs">
          {(['All', 'Breakfast', 'Meals', 'Rice', 'Snacks', 'Drinks'] as Category[]).map(name => (
            <button
              className={name === category ? 'selected' : ''}
              onClick={() => setCategory(name)}
              key={name}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="menu-grid">
        {display.map(item => (
          <FoodCard
            key={item.id}
            item={item}
            onAdd={() => add(item)}
          />
        ))}
      </div>

      {display.length === 0 && !menuLoading && (
        <Empty
          icon={<Search />}
          title="Nothing found"
          text="Try another dish or category."
        />
      )}

      {count > 0 && (
        <button
          className="floating-cart"
          onClick={() => navigate('/cart')}
        >
          <ShoppingBag size={19} />
          <span>View order</span>
          <b>{count} item{count > 1 ? 's' : ''}</b>
        </button>
      )}
    </>
  )
}

function FoodCard({
  item, onAdd
}: {
  item: MenuItem
  onAdd: () => void
}) {
  return (
    <article className={`food-card ${!item.available ? 'unavailable' : ''}`}>
      <div className="food-image">
        <img src={item.image} alt={item.name} />
        {!item.available && <span>Sold out</span>}
      </div>

      <div className="food-content">
        <div>
          <h3>{item.name}</h3>
          <p>{item.description}</p>
        </div>

        <div className="food-footer">
          <b>{money(item.price)}</b>
          {item.available
            ? <button className="add-btn" onClick={onAdd}>Add <Plus size={16} /></button>
            : <small>Currently unavailable</small>
          }
        </div>
      </div>
    </article>
  )
}

function CartPage() {
  const { cart, changeQty } = useCanteen()
  const navigate = useNavigate()

  const total = cart.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  )

  if (!cart.length) {
    return (
      <div className="center-empty">
        <Empty
          icon={<ShoppingBag />}
          title="Your order is empty"
          text="Add something delicious from today’s menu."
          action="Browse menu"
          onAction={() => navigate('/menu')}
        />
      </div>
    )
  }

  return (
    <div className="checkout-layout">
      <section>
        <button className="back" onClick={() => navigate('/menu')}>
          <ChevronLeft size={18} /> Continue browsing
        </button>

        <div className="page-title compact">
          <p className="eyebrow">YOUR ORDER</p>
          <h1>Review your order</h1>
        </div>

        <div className="cart-list">
          {cart.map(({ item, quantity }) => (
            <article className="cart-item" key={item.id}>
              <img src={item.image} alt="" />

              <div className="cart-item-info">
                <h3>{item.name}</h3>
                <p>{money(item.price)} each</p>

                <div className="quantity">
                  <button onClick={() => changeQty(item.id, -1)}>
                    <Minus size={15} />
                  </button>
                  <b>{quantity}</b>
                  <button onClick={() => changeQty(item.id, 1)}>
                    <Plus size={15} />
                  </button>
                </div>
              </div>

              <b>{money(item.price * quantity)}</b>

              <button
                className="remove"
                onClick={() => changeQty(item.id, -quantity)}
              >
                <X size={17} />
              </button>
            </article>
          ))}
        </div>
      </section>

      <aside className="order-summary">
        <h2>Order summary</h2>
        <div><span>Subtotal</span><b>{money(total)}</b></div>
        <div><span>Pickup charge</span><b className="free">Free</b></div>
        <hr />
        <div className="total"><span>Total</span><b>{money(total)}</b></div>

        <button
          className="primary full"
          onClick={() => navigate('/pickup')}
        >
          Choose pickup time
          <ChevronLeft className="flip" size={17} />
        </button>

        <p>
          <Clock3 size={15} />
          Your food is made for your selected pickup window.
        </p>
      </aside>
    </div>
  )
}

function PickupPage() {
  const { slots, cart, placeOrder } = useCanteen()
  const navigate = useNavigate()

  const [selected, setSelected] = useState('')
  const [placed, setPlaced] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')

  const totalItems = cart.reduce(
    (sum, entry) => sum + entry.quantity,
    0
  )

  if (placed) return <Navigate to="/confirmed" replace />
  if (!cart.length) return <Navigate to="/menu" />

  const choose = async () => {
    if (!selected || placing) return

    try {
      setPlacing(true)
      setError('')
      await placeOrder(selected)
      setPlaced(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not place your order. Please try again.'
      )
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="pickup-layout">
      <section>
        <button className="back" onClick={() => navigate('/cart')}>
          <ChevronLeft size={18} /> Back to order
        </button>

        <div className="page-title compact">
          <p className="eyebrow">STEP 2 OF 2</p>
          <h1>Choose pickup time</h1>
          <p>When should we have your food ready?</p>
        </div>

        <div className="pickup-note">
          <Clock3 />
          <span>Your order will be prepared for your selected pickup window.</span>
        </div>

        <div className="slot-list">
          {slots.map(slot => {
            const state = slotState(slot)
            const remaining = remainingCapacity(slot)

            return (
              <button
                key={slot.time}
                disabled={state === 'full'}
                className={`slot ${state} ${selected === slot.time ? 'selected' : ''}`}
                onClick={() => setSelected(slot.time)}
              >
                <span className="slot-time">{slot.time}</span>
                <span className="slot-capacity">
                  {state === 'full'
                    ? 'Full'
                    : remaining <= 5
                      ? `${remaining} slots left`
                      : `${remaining} slots available`}
                </span>
                {selected === slot.time && <Check size={20} />}
              </button>
            )
          })}
        </div>

        {error && <p role="alert" className="muted">{error}</p>}

        <button
          disabled={!selected || placing}
          className="primary continue"
          onClick={choose}
        >
          {placing ? 'Placing order...' : 'Confirm pickup time'}
        </button>
      </section>

      <aside className="pickup-summary">
        <p className="eyebrow">YOUR ORDER</p>
        <b>{totalItems} item{totalItems > 1 ? 's' : ''}</b>
        <p>
          Pickup slots are reserved for 10 minutes and capped at 20 orders to keep the counter moving.
        </p>
      </aside>
    </div>
  )
}


function Confirmation() {
  const { order } = useCanteen()
  const navigate = useNavigate()

  const [paying, setPaying] = useState(false)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState('')

  if (!order) return <Navigate to="/menu" />

  const handlePayment = async () => {
    if (paying || paid) return

    try {
      setPaying(true)
      setError('')

      await payForOrder(order.backendOrderId)

      setPaid(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Payment failed. Please try again.'
      )
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="confirmation">
      <div className="success-mark"><Check size={34} /></div>

      <p className="eyebrow">ORDER CONFIRMED</p>
      <h1>You’re all set.</h1>

      <p className="muted">
        We’ll notify you when your food is ready to collect.
      </p>

      <div className="confirmation-card">
        <div><span>Order ID</span><b>{order.id}</b></div>

        <div>
          <span>Pickup window</span>
          <b>{order.slot} – {addMinutes(order.slot)}</b>
        </div>

        <div>
          <span>Items</span>
          <b>
            {order.items.map(i =>
              `${i.item.name}${i.quantity > 1 ? ` × ${i.quantity}` : ''}`
            ).join(', ')}
          </b>
        </div>

        <div><span>Total</span><b>{money(order.total)}</b></div>
      </div>

      <div className="qr-preview">
        <QrCode size={122} />
        <span>Show this code at pickup</span>
      </div>

      {!paid && (
        <button
          className="primary"
          onClick={handlePayment}
          disabled={paying}
        >
          {paying ? 'Processing payment...' : 'Pay Now'}
        </button>
      )}

      {paid && (
        <p className="muted">
          Payment successful! Your order is marked as paid.
        </p>
      )}

      {error && (
        <p role="alert" className="muted">{error}</p>
      )}

      <button
        className={paid ? 'primary' : 'secondary'}
        onClick={() => navigate('/orders/track')}
      >
        View order
        <ChevronLeft className="flip" size={17} />
      </button>
    </div>
  )
}





function OrdersPage() {
  const { menu } = useCanteen()
  const navigate = useNavigate()

  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadOrders() {
      try {
        setError('')
        const result = await getMyOrders()
        setOrders(result)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not load your orders.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [])

  const activeOrders = orders.filter(
    order => !['collected', 'cancelled'].includes(order.status)
  )

  const pastOrders = orders.filter(
    order => ['collected', 'cancelled'].includes(order.status)
  )

  return (
    <>
      <div className="page-title">
        <p className="eyebrow">YOUR ACTIVITY</p>
        <h1>Orders</h1>
        <p>Keep track of your meals and pickups.</p>
      </div>

      {loading && <p>Loading your orders...</p>}

      {error && <p className="error-text">{error}</p>}

      {!loading && activeOrders.length === 0 && (
        <Empty
          icon={<ReceiptText />}
          title="No active orders"
          text="Your upcoming order will appear here."
          action="Browse menu"
          onAction={() => navigate('/menu')}
        />
      )}

      {activeOrders.map(order => (
        <article className="order-card active" key={order.id}>
          <div>
            <p className="eyebrow">ACTIVE · SC-{order.id}</p>

            <h2>
              {order.items.map(item => {
                const food = menu.find(
                  m => Number(m.id) === item.menu_item_id
                )

                return `${food?.name ?? `Menu item #${item.menu_item_id}`} × ${item.quantity}`
              }).join(', ')}
            </h2>

            <p>₹{Number(order.total_amount).toFixed(2)}</p>
            <p>Payment: {order.payment_status}</p>
          </div>

          <div className={`pill ${order.status}`}>
            {order.status}
          </div>

          <button
            className="primary"
            onClick={() => {
              navigate('/orders/track', {
                state: { backendOrderId: order.id }
              })
            }}
          >
            Track Order
          </button>
        </article>
      ))}

      <SectionHeading title="Order history" />

      {pastOrders.length === 0 && !loading && (
        <p>No completed orders yet.</p>
      )}

      <div className="history">
        {pastOrders.map(order => (
          <article className="history-row" key={order.id}>
            <div>
              <b>SC-{order.id}</b>

              <p>
                {order.items.map(item => {
                  const food = menu.find(
                    m => Number(m.id) === item.menu_item_id
                  )

                  return `${food?.name ?? `Menu item #${item.menu_item_id}`} × ${item.quantity}`
                }).join(', ')}
              </p>

              <p>
                {new Date(order.created_at).toLocaleString()}
                {' · '}
                {order.status}
              </p>
            </div>

            <b>₹{Number(order.total_amount).toFixed(2)}</b>
          </article>
        ))}
      </div>
    </>
  )
}



function History({
  id, name, amount, date
}: {
  id: string
  name: string
  amount: string
  date: string
}) {
  const { add, menu } = useCanteen()

  return (
    <article>
      <div className="history-icon"><ReceiptText size={19} /></div>
      <div>
        <b>{id}</b>
        <p>{name}</p>
        <small>{date} · Completed</small>
      </div>
      <strong>{amount}</strong>
      <button onClick={() => menu[0] && add(menu[0])}>Reorder</button>
    </article>
  )
}

const statusSteps: { status: OrderStatus; label: string }[] = [
  { status: 'placed', label: 'Order placed' },
  { status: 'preparing', label: 'Preparing your food' },
  { status: 'ready', label: 'Ready for pickup' },
  { status: 'collected', label: 'Collected' }
]




function TrackOrder() {
  const location = useLocation()
  const navigate = useNavigate()
  const { order } = useCanteen()

  const selectedBackendOrderId =
    location.state?.backendOrderId ?? order?.backendOrderId

  const [backendOrder, setBackendOrder] = useState<ApiOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadOrder() {
      try {
        setLoading(true)
        setError('')

        const result = await getMyOrders()

        const selectedOrder = selectedBackendOrderId
          ? result.find(
              item => Number(item.id) === Number(selectedBackendOrderId)
            )
          : result[0]

        setBackendOrder(selectedOrder ?? result[0] ?? null)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not load order.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadOrder()
  }, [selectedBackendOrderId])

  // Connect to WebSocket after the selected order is loaded.
  useEffect(() => {
  const trackedOrderId = selectedBackendOrderId ?? backendOrder?.id

  if (!trackedOrderId) return

  const socket = connectOrderWebSocket((data: any) => {
    const eventOrderId = Number(data.order_id)

    if (eventOrderId !== Number(trackedOrderId)) return

    if (data.event === 'order_status_updated' && data.status) {
      const validStatuses = [
        'placed',
        'preparing',
        'ready',
        'collected',
        'cancelled'
      ]

      if (!validStatuses.includes(data.status)) return

      setBackendOrder(current =>
        current
          ? { ...current, status: data.status }
          : current
      )
    }
  })

  return () => {
    socket.close()
  }
}, [selectedBackendOrderId, backendOrder?.id])

  if (loading) {
    return <p>Loading order details...</p>
  }

  if (!backendOrder) {
    return (
      <div className="tracking">
        <p className="error-text">
          {error || 'No order found. Please check My Orders.'}
        </p>
        <button className="secondary" onClick={() => navigate('/orders')}>
          Back to Orders
        </button>
      </div>
    )
  }

  const trackedStatus = backendOrder.status

  const completeIndex = statusSteps.findIndex(
    step => step.status === trackedStatus
  )

  const ready = trackedStatus === 'ready'
  const cancelled = trackedStatus === 'cancelled'

  const displayOrderId = `SC-${backendOrder.id}`
  const counter = order?.counter ?? 'Main Counter'
  const slot = order?.slot ?? 'Pickup counter'

  return (
    <div className="tracking">
      <button className="back" onClick={() => navigate('/orders')}>
        <ChevronLeft size={18} /> All orders
      </button>

      {cancelled ? (
        <p className="muted">This order has been cancelled.</p>
      ) : ready ? (
        <div className="ready-banner">
          <PackageCheck />
          <div>
            <b>Your food is ready.</b>
            <span>Please collect it from {counter}.</span>
          </div>
        </div>
      ) : (
        <p className="muted">
          Current status: <b>{trackedStatus}</b>
        </p>
      )}

      <p className="eyebrow">ORDER {displayOrderId}</p>

      <h1>
        {cancelled
          ? 'Order cancelled'
          : ready
            ? 'Ready for pickup'
            : 'Your order is on track'}
      </h1>

      <div className="track-grid">
        <section className="timeline">
          {statusSteps.map((step, index) => (
            <div
              className={
                !cancelled && index <= completeIndex ? 'done' : ''
              }
              key={step.status}
            >
              <i>
                {!cancelled && index <= completeIndex
                  ? <Check size={14} />
                  : null}
              </i>

              <span>
                <b>{step.label}</b>

                {step.status === 'preparing' && trackedStatus === 'preparing' && (
                  <small>Kitchen team is working on it</small>
                  )}
                {step.status === 'ready' && ready && (
                  <small>Your order is ready to collect</small>
                )}
              </span>
            </div>
          ))}
        </section>

        <aside className="pickup-pass">
          <p>COLLECTION PASS</p>
          <QrCode size={150} />
          <h3>{displayOrderId}</h3>
          <b>{slot}</b>
          <span>{counter}</span>
        </aside>
      </div>
    </div>
  )
}


function Profile() {

  return (
    <>
      <div className="page-title">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>Profile</h1>
      </div>

      <section className="profile-card">
        <div className="avatar">K</div>
        <div>
          <h2>Anu</h2>

          <p>anu@college.edu · CSE</p>
        </div>
      </section>

      <section className="settings">
        <button><Bell /> Notifications <ChevronLeft className="flip" /></button>
        <button><CreditCard /> Saved payment methods <ChevronLeft className="flip" /></button>
      </section>
    </>
  )
}


function StaffShell() {
  return (
    <div className="ops-shell">
      <aside className="ops-nav">
        <Brand />
        <p>MAIN CANTEEN</p>

        <NavLink to="/" end>
          <LayoutDashboard /> Overview
        </NavLink>

        <NavLink to="/kitchen">
          <CookingPot /> Kitchen queue
        </NavLink>

        <NavLink to="/manage-menu">
          <UtensilsCrossed /> Menu availability
        </NavLink>

        <NavLink to="/surplus">
          <PackageCheck /> Surplus Food
        </NavLink>

        <NavLink to="/demand">
          <BarChart3 /> Demand Predictions
        </NavLink>
      </aside>

      <main className="ops-main">
        <Routes>
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/manage-menu" element={<ManageMenu />} />
          <Route path="/surplus" element={<StaffSurplus />} />
          <Route path="/demand" element={<DemandDashboard />} />
          <Route path="/" element={<StaffDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function StaffDashboard() {
  const { order, updateOrder } = useCanteen()
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [claims, setClaims] = useState<ApiStaffFoodClaim[]>([])
  const [pendingNgos, setPendingNgos] = useState<ApiUser[]>([])
  const [ngosLoading, setNgosLoading] = useState(true)
  const [ngosError, setNgosError] = useState('')
  const [approvingNgoId, setApprovingNgoId] = useState<number | null>(null)
  const [ngoMessage, setNgoMessage] = useState('')
  const [claimsLoading, setClaimsLoading] = useState(true)
  const [claimsError, setClaimsError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadOrders() {
    try {
      setLoading(true)
      setError('')
      const data = await getAllOrders()
      setOrders(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders')
    } finally {
      setLoading(false)
    }
  }
  async function loadClaims() {
    try {
      setClaimsLoading(true)
      setClaimsError('')
      const data = await getAllClaims()
      setClaims(data)
    } catch (err) {
      setClaimsError(
        err instanceof Error ? err.message : 'Unable to load NGO claims'
      )
    } finally {
      setClaimsLoading(false)
    }
  }

  async function loadPendingNgos() {
    try {
      setNgosLoading(true)
      setNgosError('')
      const data = await getPendingNgos()
      setPendingNgos(data)
    } catch (err) {
      setNgosError(
        err instanceof Error ? err.message : 'Unable to load pending NGO accounts'
      )
    } finally {
      setNgosLoading(false)
    }
  }

  async function handleApproveNgo(userId: number) {
    try {
      setApprovingNgoId(userId)
      setNgosError('')
      setNgoMessage('')
      const approvedUser = await approveNgo(userId)
      setPendingNgos(current => current.filter(ngo => ngo.id !== approvedUser.id))
      setNgoMessage(`${approvedUser.name} has been approved successfully.`)
    } catch (err) {
      setNgosError(
        err instanceof Error ? err.message : 'Unable to approve NGO account'
      )
    } finally {
      setApprovingNgoId(null)
    }
  }

  useEffect(() => {
    loadOrders()
    loadClaims()
    loadPendingNgos()
  }, [])

  const today = new Date().toDateString()

  const todayOrders = orders.filter(
    item => new Date(item.created_at).toDateString() === today
  )

  const preparing = orders.filter(item => item.status === 'preparing')
  const ready = orders.filter(item => item.status === 'ready')
  const cancelled = orders.filter(item => item.status === 'cancelled')

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">STAFF OVERVIEW</p>
          <h1>Good afternoon, canteen team</h1>
        </div>
        <button className="secondary" onClick={loadOrders}>
          <Settings2 size={17} /> Refresh statistics
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <h2>NGO Management</h2>
            <p>Review and approve NGO registration requests.</p>
          </div>
          <button className="secondary" onClick={loadPendingNgos} disabled={ngosLoading}>
            <Settings2 size={17} /> Refresh NGOs
          </button>
        </div>

        {ngoMessage && <p>{ngoMessage}</p>}
        {ngosError && <p className="error-message">{ngosError}</p>}

        {ngosLoading ? (
          <p>Loading pending NGO registrations...</p>
        ) : pendingNgos.length === 0 ? (
          <p>No pending NGO approvals.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>NGO ID</th>
                <th>NGO Name</th>
                <th>Email</th>
                <th>Approval Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingNgos.map(ngo => (
                <tr key={ngo.id}>
                  <td>#{ngo.id}</td>
                  <td>{ngo.name}</td>
                  <td>{ngo.email}</td>
                  <td>
                    <span className="queue-state placed">Pending</span>
                  </td>
                  <td>
                    <button
                      className="primary"
                      disabled={approvingNgoId === ngo.id}
                      onClick={() => handleApproveNgo(ngo.id)}
                    >
                      {approvingNgoId === ngo.id ? 'Approving...' : 'Approve NGO'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="metric-grid">
        <Metric
          label="Today's orders"
          value={loading ? '...' : String(todayOrders.length)}
          icon={<ReceiptText />}
        />
        <Metric
          label="Preparing"
          value={loading ? '...' : String(preparing.length)}
          icon={<CookingPot />}
          tone="amber"
        />
        <Metric
          label="Ready"
          value={loading ? '...' : String(ready.length)}
          icon={<PackageCheck />}
          tone="green"
        />
        <Metric
          label="Cancelled"
          value={loading ? '...' : String(cancelled.length)}
          icon={<Clock3 />}
          tone="red"
        />
      </div>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <h2>Recent orders</h2>
            <p>Live order information from the backend</p>
          </div>
        </div>

        {loading ? (
          <p>Loading orders...</p>
        ) : orders.length === 0 ? (
          <p>No orders available yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Created</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 5).map(item => (
                <tr key={item.id}>
                  <td><b>SC-{item.id}</b></td>
                  <td>{new Date(item.created_at).toLocaleString()}</td>
                  <td>₹{item.total_amount}</td>
                  <td>
                    <span className={`queue-state ${item.status}`}>
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <h2>NGO Food Claims</h2>
            <p>Surplus food claimed by registered NGOs</p>
          </div>
          <button className="secondary" onClick={loadClaims}>
            <Settings2 size={17} /> Refresh claims
          </button>
        </div>

        {!claimsLoading && !claimsError && (
          <div className="claims-summary-grid">
            <div className="metric">
              <div>#</div>
              <span>Total Claims</span>
              <b>{claims.length}</b>
            </div>

            <div className="metric amber">
              <div>🍱</div>
              <span>Total Food Claimed</span>
              <b>
                {claims.reduce((total, claim) => total + claim.quantity, 0)}
              </b>
            </div>
          </div>
        )}

        {!claimsLoading && !claimsError && claims.length > 0 && (
          <div className="ops-panel">
            <h3>NGO-wise Claim Statistics</h3>
            <table>
              <thead>
                <tr>
                  <th>NGO Name</th>
                  <th>Email</th>
                  <th>Total Claims</th>
                  <th>Total Quantity</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(
                  claims.reduce<
                    Record<string, {
                      ngo_name: string
                      ngo_email: string
                      totalClaims: number
                      totalQuantity: number
                    }>
                  >((groups, claim) => {
                    const key = claim.ngo_email

                    if (!groups[key]) {
                      groups[key] = {
                        ngo_name: claim.ngo_name,
                        ngo_email: claim.ngo_email,
                        totalClaims: 0,
                        totalQuantity: 0,
                      }
                    }

                    groups[key].totalClaims += 1
                    groups[key].totalQuantity += claim.quantity
                    return groups
                  }, {})
                ).map(ngo => (
                  <tr key={ngo.ngo_email}>
                    <td>{ngo.ngo_name}</td>
                    <td>{ngo.ngo_email}</td>
                    <td>{ngo.totalClaims}</td>
                    <td>{ngo.totalQuantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {claimsLoading ? (
          <p>Loading NGO claims...</p>
        ) : claimsError ? (
          <p className="error-message">{claimsError}</p>
        ) : claims.length === 0 ? (
          <p>No NGO claims yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Food</th>
                <th>NGO Name</th>
                <th>Email</th>
                <th>Quantity</th>
                <th>Claimed On</th>
              </tr>
            </thead>
            <tbody>
              {claims.map(claim => (
                <tr key={claim.id}>
                  <td>#{claim.id}</td>
                  <td>{claim.food_name.trim()}</td>
                  <td>{claim.ngo_name}</td>
                  <td>{claim.ngo_email}</td>
                  <td>{claim.quantity}</td>
                  <td>{new Date(claim.claimed_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {order && (
        <section className="incoming-order">
          <div>
            <p className="eyebrow">NEW STUDENT ORDER</p>
            <h3>{order.id} · {order.slot}</h3>
            <p>
              {order.items.map(i => `${i.item.name} × ${i.quantity}`).join(', ')}
            </p>
          </div>

          <div className="order-actions">
            {order.status === 'placed' && (
              <button className="primary" onClick={() => updateOrder('preparing')}>
                Start preparation
              </button>
            )}
            {order.status === 'preparing' && (
              <button className="primary" onClick={() => updateOrder('ready')}>
                Mark ready
              </button>
            )}
            {order.status === 'ready' && (
              <button className="secondary" onClick={() => updateOrder('collected')}>
                Mark collected
              </button>
            )}
          </div>
        </section>
      )}
    </>
  )
}

function Metric({
  label, value, icon, tone = ''
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone?: string
}) {
  return (
    <article className={`metric ${tone}`}>
      <div>{icon}</div>
      <span>{label}</span>
      <b>{value}</b>
    </article>
  )
}



function Kitchen() {
  const { menu } = useCanteen()

  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  async function loadOrders() {
    try {
      setError('')
      const result = await getAllOrders()
      setOrders(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  async function changeStatus(
    orderId: number,
    status: 'preparing' | 'ready' | 'collected'
  ) {
    try {
      setUpdatingId(orderId)
      setError('')

      const updated = await updateOrderStatus(orderId, status)

      setOrders(current =>
        current.map(order => order.id === orderId ? updated : order)
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">KITCHEN CONTROL</p>
          <h1>Kitchen queue</h1>
          <p>Manage and update student orders.</p>
        </div>

        <button className="secondary" onClick={loadOrders}>
          Refresh orders
        </button>
      </div>

      {loading && <p>Loading orders...</p>}

      {error && <p className="error-text">{error}</p>}

      {!loading && orders.length === 0 && (
        <p>No orders found.</p>
      )}

      {orders.map(order => (
        <section className="ops-panel" key={order.id}>
          <div className="panel-header">
            <div>
              <h2>Order #{order.id}</h2>
              <p>
                {order.created_at
                  ? new Date(order.created_at).toLocaleString()
                  : 'Date unavailable'}
              </p>
            </div>

            <span className={`pill ${order.status}`}>
              {order.status}
            </span>
          </div>

          <div className="incoming-row">
            {order.items.map((item, index) => {
              const food = menu.find(
                menuItem => Number(menuItem.id) === item.menu_item_id
              )

              return (
                <span key={`${item.menu_item_id}-${index}`}>
                  {item.quantity} × {food?.name ?? `Menu item #${item.menu_item_id}`}
                </span>
              )
            })}
          </div>

          <p>
            <strong>Total:</strong> ₹
            {Number(order.total_amount).toFixed(2)}
          </p>

          <p>
            <strong>Payment:</strong> {order.payment_status}
          </p>

          <div className="batch-footer">
            {order.status === 'placed' && (
              <button
                className="primary"
                disabled={updatingId === order.id}
                onClick={() => changeStatus(order.id, 'preparing')}
              >
                {updatingId === order.id ? 'Updating...' : 'Accept order'}
              </button>
            )}

            {order.status === 'preparing' && (
              <button
                className="primary"
                disabled={updatingId === order.id}
                onClick={() => changeStatus(order.id, 'ready')}
              >
                {updatingId === order.id ? 'Updating...' : 'Mark ready'}
              </button>
            )}

            {order.status === 'ready' && (
              <button
                className="primary"
                disabled={updatingId === order.id}
                onClick={() => changeStatus(order.id, 'collected')}
              >
                {updatingId === order.id ? 'Updating...' : 'Mark collected'}
              </button>
            )}
          </div>
        </section>
      ))}
    </>
  )
}

function ManageMenu() {
  const { menu, toggleAvailability } = useCanteen()

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">SERVICE SETTINGS</p>
          <h1>Menu availability</h1>
          <p>Pause dishes when the kitchen runs low.</p>
        </div>
      </div>

      <div className="availability-list">
        {menu.map(item => (
          <article key={item.id}>
            <img src={item.image} alt="" />
            <div>
              <b>{item.name}</b>
              <p>{item.category} · {money(item.price)}</p>
            </div>
            <button
              className={item.available ? 'availability on' : 'availability'}
              onClick={() => toggleAvailability(item.id)}
            >
              {item.available ? 'Available' : 'Sold out'}
            </button>
          </article>
        ))}
      </div>
    </>
  )
}

function StaffSurplus() {
  const [foodName, setFoodName] = useState('')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [expiryTime, setExpiryTime] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      setLoading(true)
      setError('')
      setMessage('')

      await createSurplus({
        food_name: foodName,
        description: description || null,
        quantity,
        expiry_time: new Date(expiryTime).toISOString()
      })

      setMessage('Surplus food published successfully! Approved NGOs can now view it.')

      setFoodName('')
      setDescription('')
      setQuantity(1)
      setExpiryTime('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to publish surplus food'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">FOOD RESCUE MANAGEMENT</p>
          <h1>Surplus Food</h1>
          <p>Publish excess food for approved NGO partners.</p>
        </div>
      </div>

      <section className="ops-panel">
        <h2>Create food donation</h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label>Food name</label>
            <input
              type="text"
              value={foodName}
              onChange={event => setFoodName(event.target.value)}
              placeholder="Example: Vegetable Fried Rice"
              minLength={2}
              maxLength={150}
              required
            />
          </div>

          <div>
            <label>Description</label>
            <textarea
              value={description}
              onChange={event => setDescription(event.target.value)}
              placeholder="Describe the available food"
              rows={3}
            />
          </div>

          <div>
            <label>Available quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={event => setQuantity(Number(event.target.value))}
              required
            />
          </div>

          <div>
            <label>Expiry date and time</label>
            <input
              type="datetime-local"
              value={expiryTime}
              min={new Date().toISOString().slice(0, 16)}
              onChange={event => setExpiryTime(event.target.value)}
              required
            />
          </div>

          {error && <p className="error-message">{error}</p>}
          {message && <p>{message}</p>}

          <button
            type="submit"
            className="primary"
            disabled={loading}
          >
            {loading ? 'Publishing...' : 'Publish surplus food'}
          </button>
        </form>
      </section>
    </>
  )
}
function DemandDashboard() {
  const [predictions, setPredictions] = useState<ApiDemandPrediction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadPredictions() {
    try {
      setLoading(true)
      setError('')
      const data = await getDemandPredictions()
      setPredictions(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load predictions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPredictions()
  }, [])

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">SMART ANALYTICS</p>
          <h1>Demand Predictions</h1>
          <p>Seven-day demand estimates based on previous order history.</p>
        </div>
        <button className="secondary" onClick={loadPredictions}>
          Refresh
        </button>
      </div>

      {loading && <p>Loading demand predictions...</p>}
      {error && <p className="error-message">{error}</p>}

      {!loading && !error && predictions.length === 0 && (
        <p>No demand prediction data available yet.</p>
      )}

      {!loading && !error && predictions.length > 0 && (
        <div className="availability-list">
          {predictions.map(item => (
            <article key={item.menu_item_id}>
              <div>
                <b>{item.food_name}</b>
                <p>Previous orders: {item.total_orders}</p>
                <p>Average daily demand: {item.average_daily_demand}</p>
                <p>Predicted demand: {item.predicted_demand}</p>
                <p>Actual demand: {item.actual_demand}</p>
                <p>Prediction accuracy: {item.prediction_accuracy === null ? 'Not enough data' : `${item.prediction_accuracy}%`}</p>
                <p>{item.recommendation}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

function AdminShell() {

  return (
    <div className="ops-shell">
      <aside className="ops-nav">
        <Brand />
        <p>ADMINISTRATION</p>
        <NavLink to="/"><BarChart3 /> Analytics</NavLink>
        <NavLink to="/kitchen"><CookingPot /> Kitchen operations</NavLink>
        <NavLink to="/manage-menu"><UtensilsCrossed /> Menu availability</NavLink>
        </aside>

      <main className="ops-main">
        <Routes>
          <Route path="*" element={<Analytics />} />
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/manage-menu" element={<ManageMenu />} />
        </Routes>
      </main>
    </div>
  )
}
function NGOShell() {
  return (
    <div className="ops-shell">
      <aside className="ops-nav">
        <Brand />
        <p>FOOD RESCUE</p>

        <NavLink to="/" end>
          Available surplus
        </NavLink>

        <NavLink to="/claims">
          My claims
        </NavLink>
      </aside>

      <main className="ops-main">
        <Routes>
          <Route path="/" element={<NGODashboard />} />
          <Route path="/claims" element={<NGOClaims />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function NGODashboard() {
  const [foods, setFoods] = useState<ApiSurplusFood[]>([])
  const [claimedFoodIds, setClaimedFoodIds] = useState<number[]>([])
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadSurplus() {
    try {
      setLoading(true)
      setError('')

      const [data, myClaims] = await Promise.all([
        getAvailableSurplus(),
        getMyClaims()
      ])

      setFoods(data)
      setClaimedFoodIds(
        myClaims.map(claim => claim.surplus_food_id)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load surplus food'
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleClaim(food: ApiSurplusFood) {
    const quantity = quantities[food.id] ?? 1

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > food.quantity
    ) {
      setError(`Enter a quantity between 1 and ${food.quantity}.`)
      return
    }

    try {
      setError('')
      setMessage('')

      await claimSurplus(food.id, quantity)

      setMessage(
        `Successfully claimed ${quantity} unit(s) of ${food.food_name}.`
      )

      await loadSurplus()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to claim food'
      )

      await loadSurplus()
    }
  }

  useEffect(() => {
    loadSurplus()
  }, [])

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">FOOD RESCUE</p>
          <h1>Available surplus food</h1>
          <p>Find food donations available for collection.</p>
        </div>

        <button className="secondary" onClick={loadSurplus}>
          Refresh
        </button>
      </div>

      {loading && <p>Loading available food...</p>}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {message && <p>{message}</p>}

      {!loading && !error && foods.length === 0 && (
        <Empty
          icon={<UtensilsCrossed />}
          title="No surplus food available"
          text="Check again later for new food donations."
        />
      )}

      <div className="availability-list">
        {foods.map(food => {
          const alreadyClaimed = claimedFoodIds.includes(food.id)

          return (
            <article key={food.id}>
              <div>
                <b>{food.food_name}</b>

                <p>
                  {food.description || 'No description available'}
                </p>

                <p>
                  Available quantity: {food.quantity}
                </p>

                <p>
                  Expires: {new Date(food.expiry_time).toLocaleString()}
                </p>
              </div>

              <div>
                {alreadyClaimed ? (
                  <button
                    className="availability"
                    disabled
                  >
                    Already claimed
                  </button>
                ) : (
                  <>
                    <input
                      type="number"
                      min="1"
                      max={food.quantity}
                      value={quantities[food.id] ?? 1}
                      onChange={event =>
                        setQuantities(previous => ({
                          ...previous,
                          [food.id]: Number(event.target.value)
                        }))
                      }
                    />

                    <button
                      className="availability on"
                      onClick={() => handleClaim(food)}
                    >
                      Claim food
                    </button>
                  </>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

function NGOClaims() {
  const [claims, setClaims] = useState<ApiFoodClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadClaims() {
    try {
      setLoading(true)
      setError('')
      const data = await getMyClaims()
      setClaims(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load claims')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClaims()
  }, [])

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">FOOD RESCUE</p>
          <h1>My claims</h1>
          <p>View the surplus food claimed by your NGO.</p>
        </div>

        <button className="secondary" onClick={loadClaims}>
          Refresh
        </button>
      </div>

      {loading && <p>Loading your claims...</p>}
      {error && <p className="error-message">{error}</p>}

      {!loading && !error && claims.length === 0 && (
        <Empty
          icon={<PackageCheck />}
          title="No claims yet"
          text="Your claimed surplus food will appear here."
        />
      )}

      <div className="availability-list">
        {claims.map(claim => (
          <article key={claim.id}>
            <div>
              <b>Food post #{claim.surplus_food_id}</b>
              <p>Quantity claimed: {claim.quantity}</p>
              <p>
                Claimed on: {new Date(claim.claimed_at).toLocaleString()}
              </p>
              <small>Claim ID: {claim.id}</small>
            </div>
            <span className="availability on">Claimed</span>
          </article>
        ))}
      </div>
    </>
  )
}
function Analytics() {
  const utilization = [65, 92, 80, 45, 25, 10]

  return (
    <>
      <div className="ops-heading">
        <div>
          <p className="eyebrow">OPERATIONS OVERVIEW</p>
          <h1>Today’s performance</h1>
          <p>Sunday, September 7 · Main Canteen</p>
        </div>
        <button className="secondary">Download report</button>
      </div>

      <div className="metric-grid">
        <Metric label="Total orders" value="184" icon={<ReceiptText />} />
        <Metric label="Revenue" value="₹14,280" icon={<CreditCard />} tone="green" />
        <Metric label="Avg. preparation" value="8 min" icon={<Clock3 />} tone="amber" />
        <Metric label="Avg. pickup delay" value="3 min" icon={<Users />} />
      </div>

      <div className="analytics-grid">
        <section className="ops-panel">
          <div className="panel-header">
            <div>
              <h2>Slot utilization</h2>
              <p>Booked capacity across lunch service</p>
            </div>
            <b>76% avg.</b>
          </div>

          <div className="bar-chart">
            {utilization.map((value, i) => (
              <div key={i}>
                <div className="bar">
                  <span style={{ height: `${value}%` }} />
                </div>
                <small>{['12:20', '12:30', '12:40', '12:50', '1:00', '1:10'][i]}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="ops-panel insight">
          <p className="eyebrow">SERVICE INSIGHT</p>
          <h2>12:40 PM is the peak window</h2>
          <p>
            It reached 92% capacity today. Consider opening an additional counter at 12:35 PM.
          </p>
          <div><span>Most popular food</span><b>Chicken Rice</b></div>
          <div><span>Cancelled orders</span><b>4</b></div>
        </section>
      </div>
    </>
  )
}

function Empty({
  icon, title, text, action, onAction
}: {
  icon: React.ReactNode
  title: string
  text: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="empty">
      <div>{icon}</div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action && (
        <button className="primary" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  )
}

function addMinutes(time: string) {
  const [clock, suffix] = time.split(' ')
  const [h, m] = clock.split(':').map(Number)
  const value = m + 10

  return `${value >= 60 ? h + 1 : h}:${String(value % 60).padStart(2, '0')} ${suffix}`
}

export default App
