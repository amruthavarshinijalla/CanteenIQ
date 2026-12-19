
import type { ApiMenuItem, MenuItem, Category } from '../types'

const categoryMap: Record<string, Category> = {
  breakfast: 'Breakfast',
  meals: 'Meals',
  rice: 'Rice',
  snacks: 'Snacks',
  drinks: 'Drinks',
}

const foodImages: Record<string, string> = {
  'Chicken Rice':
    'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=700&q=85',

  'Veg Meals':
    'https://keralacurryhouse.com/cdn/shop/files/SPECIALMEAL_VEG.jpg?v=1756317925',

  'Paneer Rice':
    'https://www.whiskaffair.com/wp-content/uploads/2025/02/Schezwan-Paneer-Fried-Rice-2-3.jpg',

  'Egg Noodles':
    'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=700&q=85',

  'Masala Dosa':
    'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=700&q=85',

  'Idli & Vada':
    'https://instamart-media-assets.swiggy.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,h_960,w_960/InstamartAssets/idli_vada.webp',

  'Lemon Rice':
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcShKwTT5suQRtBpMk0UNpdZ28NAaMagICdO5PbI7MBlwVY1_cNL9XMzdOs&s=10',

  'Chicken Sandwich':
    'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=85',

  'Veg Puff':
    'https://www.thesugarandspice.com/cdn/shop/files/CopyofLSD07524.png?v=1741764906',

  'Samosa':
    'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=700&q=85',

  'Masala Tea':
    'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=700&q=85',

  'Filter Coffee':
    'https://images.unsplash.com/photo-1512568400610-62da28bc8a13?auto=format&fit=crop&w=700&q=85',

  'Lime Soda':
    'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=85',
}

const fallbackImage =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700&q=85'

export function mapApiMenuItem(item: ApiMenuItem): MenuItem {
  const category =
    categoryMap[item.category.toLowerCase()] || 'Meals'

  return {
    id: String(item.id),
    name: item.name,
    description: item.description || '',
    price: Number(item.price),
    category: category as Exclude<Category, 'All'>,
    image: foodImages[item.name] || fallbackImage,
    available: item.is_available && item.stock_quantity > 0,
    popular: false,
  }
}
