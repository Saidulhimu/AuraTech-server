/**
 * Read-only preview catalog served ONLY when MongoDB is not configured yet
 * so public storefront browsing works cleanly out of the box without 500 errors.
 */
const demoProducts = [
  {
    _id: '660000000000000000000001',
    title: 'Apple iPhone 15 Pro Max (256GB)',
    brand: 'Apple',
    category: 'Smartphones',
    price: 154999,
    stock: 12,
    description:
      'Grade-5 titanium chassis powered by the A17 Pro chip, 5x tetraprism telephoto camera, and USB-C 10Gbps transfer.',
    imageUrl:
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Display: '6.7" Super Retina XDR 120Hz',
      Processor: 'Apple A17 Pro (3nm)',
      Storage: '256GB NVMe',
      Battery: '4422 mAh • USB-C',
    },
    warranty: '1 Year Official Apple Warranty',
    isFeatured: true,
    avgRating: 4.9,
    reviewCount: 2,
    soldCount: 42,
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000002',
    title: 'MacBook Pro 14 M3 Pro (18GB / 512GB)',
    brand: 'Apple',
    category: 'Laptops',
    price: 228000,
    stock: 6,
    description:
      'Liquid Retina XDR display with M3 Pro silicon, silent thermal architecture, and up to 18 hours of battery life.',
    imageUrl:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Chip: 'Apple M3 Pro (11-Core CPU)',
      Memory: '18GB Unified RAM',
      Storage: '512GB SSD',
      Display: '14.2" Liquid Retina XDR',
    },
    warranty: '1 Year Official Warranty',
    isFeatured: true,
    avgRating: 5.0,
    reviewCount: 1,
    soldCount: 19,
    createdAt: '2026-11-03T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000003',
    title: 'Sony WH-1000XM5 Wireless ANC Headphones',
    brand: 'Sony',
    category: 'Audio',
    price: 36500,
    stock: 18,
    description:
      'Dual-processor noise cancellation with 8 microphones, LDAC high-resolution wireless audio, and 30-hour battery.',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Driver: '30mm Carbon Fiber Composite',
      Codec: 'LDAC / AAC / SBC',
      Battery: '30 hrs (ANC On)',
      Connectivity: 'Bluetooth 5.2 Multipoint',
    },
    warranty: '1 Year Sony Service Warranty',
    isFeatured: true,
    avgRating: 4.8,
    reviewCount: 2,
    soldCount: 54,
    createdAt: '2026-11-05T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000004',
    title: 'Amazfit GTR 4 Smart Fitness Watch',
    brand: 'Amazfit',
    category: 'Wearables',
    price: 18500,
    stock: 14,
    description:
      'Dual-band GPS, 1.43-inch AMOLED display, Bluetooth calling, and up to 14 days of typical battery endurance.',
    imageUrl:
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Display: '1.43" AMOLED (466×466)',
      WaterResistance: '5 ATM',
      Battery: 'Up to 14 Days',
    },
    warranty: '1 Year Official Warranty',
    isFeatured: true,
    avgRating: 4.6,
    reviewCount: 1,
    soldCount: 31,
    createdAt: '2026-11-07T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000005',
    title: 'Keychron K2 Pro QMK/VIA Mechanical Keyboard',
    brand: 'Keychron',
    category: 'Accessories',
    price: 11800,
    stock: 22,
    description:
      'Hot-swappable 75% wireless mechanical keyboard with double-shot PBT keycaps, aluminum frame, and Mac/Windows layout.',
    imageUrl:
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Layout: '75% (84 Keys)',
      Switches: 'Hot-Swappable Mechanical',
      Firmware: 'QMK / VIA Programmable',
      Connectivity: 'Bluetooth 5.1 / USB-C',
    },
    warranty: '1 Year Official Warranty',
    isFeatured: true,
    avgRating: 4.9,
    reviewCount: 1,
    soldCount: 37,
    createdAt: '2026-11-09T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000006',
    title: 'Logitech MX Master 3S Wireless Mouse',
    brand: 'Logitech',
    category: 'Accessories',
    price: 11200,
    stock: 15,
    description:
      '8,000 DPI Darkfield sensor tracks on glass, quiet tactile clicks, and MagSpeed electromagnetic scrolling.',
    imageUrl:
      'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Sensor: '8000 DPI Darkfield',
      Devices: 'Up to 3 Devices (Easy-Switch)',
      Charging: 'USB-C Fast Charge',
    },
    warranty: '1 Year Official Warranty',
    isFeatured: true,
    avgRating: 4.9,
    reviewCount: 1,
    soldCount: 44,
    createdAt: '2026-11-11T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000007',
    title: 'Anker 737 Power Bank (24,000mAh 140W)',
    brand: 'Anker',
    category: 'Power & Charging',
    price: 14500,
    stock: 20,
    description:
      'Bi-directional PD 3.1 140W fast charging with smart digital power readout for laptops, tablets, and phones.',
    imageUrl:
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Capacity: '24,000 mAh',
      MaxOutput: '140W USB-C PD 3.1',
      Ports: '2× USB-C + 1× USB-A',
    },
    warranty: '18 Months Official Warranty',
    isFeatured: true,
    avgRating: 4.8,
    reviewCount: 1,
    soldCount: 29,
    createdAt: '2026-11-12T10:00:00.000Z',
  },
  {
    _id: '660000000000000000000008',
    title: 'Samsung Galaxy S24 Ultra (12GB / 256GB)',
    brand: 'Samsung',
    category: 'Smartphones',
    price: 142999,
    stock: 9,
    description:
      'Titanium frame with integrated S-Pen, 200MP quad-telephoto camera system, and Snapdragon 8 Gen 3 performance.',
    imageUrl:
      'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=800&q=80',
    ],
    specs: {
      Display: '6.8" Dynamic AMOLED 2X',
      Chipset: 'Snapdragon 8 Gen 3',
      Camera: '200MP + 50MP 5x + 12MP',
    },
    warranty: '1 Year Official Warranty',
    isFeatured: true,
    avgRating: 4.9,
    reviewCount: 1,
    soldCount: 25,
    createdAt: '2026-11-15T10:00:00.000Z',
  },
];

const demoReviews = [
  {
    _id: 'rev-demo-1',
    productId: '660000000000000000000003',
    productTitle: 'Sony WH-1000XM5 Wireless ANC Headphones',
    buyerName: 'Shoab Akther',
    buyerPhoto: '/shoab.jpeg',
    rating: 5,
    comment: 'Active noise cancellation works great on flights and the packaging arrived sealed.',
    verifiedPurchase: true,
  },
  {
    _id: 'rev-demo-2',
    productId: '660000000000000000000004',
    buyerName: 'Jannatul Ferdous',
    buyerPhoto: '/jfr.jpeg',
    rating: 5,
    comment: 'Sharp AMOLED screen and battery easily lasts over a week with notifications on.',
    verifiedPurchase: true,
  },
  {
    _id: 'rev-demo-3',
    productId: '660000000000000000000005',
    buyerName: 'Saidul Islam',
    buyerPhoto: '/saidul.jpg',
    rating: 5,
    comment: 'Solid aluminum frame and reliable Bluetooth switching between laptop and tablet.',
    verifiedPurchase: true,
  },
  {
    _id: 'rev-demo-4',
    productId: '660000000000000000000006',
    buyerName: 'Sumaiya Islam',
    buyerPhoto: '/shova.jpeg',
    rating: 5,
    comment: 'Ergonomic grip makes long editing sessions comfortable and MagSpeed scroll is silent.',
    verifiedPurchase: true,
  },
];

function queryDemoProducts({
  search = '',
  category = '',
  brand = '',
  minPrice,
  maxPrice,
  inStock,
  featured,
  sort = 'newest',
  page = 1,
  limit = 12,
}) {
  let list = [...demoProducts];

  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }
  if (category && category !== 'All') {
    list = list.filter((p) => p.category === category);
  }
  if (brand && brand !== 'All') {
    list = list.filter((p) => p.brand === brand);
  }
  if (minPrice !== undefined && minPrice !== '') {
    list = list.filter((p) => p.price >= Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    list = list.filter((p) => p.price <= Number(maxPrice));
  }
  if (inStock === 'true') {
    list = list.filter((p) => p.stock > 0);
  }
  if (featured === 'true') {
    list = list.filter((p) => p.isFeatured);
  }

  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') list.sort((a, b) => b.avgRating - a.avgRating);
  else if (sort === 'bestselling') list.sort((a, b) => b.soldCount - a.soldCount);
  else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
  const start = (pageNum - 1) * limitNum;

  return {
    items: list.slice(start, start + limitNum),
    total: list.length,
    page: pageNum,
    totalPages: Math.max(1, Math.ceil(list.length / limitNum)),
    brands: [...new Set(demoProducts.map((p) => p.brand))].sort(),
    source: 'demo-preview',
  };
}

module.exports = { demoProducts, demoReviews, queryDemoProducts };
