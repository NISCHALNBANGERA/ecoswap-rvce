export const RVCE_DOMAIN = 'rvce.edu.in';
export const RVCE_EMAIL_REGEX = /^[^\s@]+@rvce\.edu\.in$/i;

export const CATEGORIES = [
  {
    id: 'Electronics and Gadgets',
    label: 'Electronics and Gadgets',
    shortLabel: 'Electronics',
    description: 'Headphones, smartwatches, power banks, speakers & more',
  },
  {
    id: 'Electronic Components',
    label: 'Electronic Components',
    shortLabel: 'Components',
    description: 'Arduino, Raspberry Pi, sensors, breadboards & ICs',
  },
  {
    id: 'Engineering Books',
    label: 'Engineering Books',
    shortLabel: 'Books',
    description: 'Semester textbooks, GATE prep, lab manuals & guides',
  },
  {
    id: 'Calculators',
    label: 'Calculators',
    shortLabel: 'Calculators',
    description: 'Scientific & programmable calculators (Casio fx-991EX, etc.)',
  },
  {
    id: 'Laptops and Accessories',
    label: 'Laptops and Accessories',
    shortLabel: 'Laptops',
    description: 'Laptops, cooling pads, stands, chargers, mice & keyboards',
  },
  {
    id: 'Mobile Accessories',
    label: 'Mobile Accessories',
    shortLabel: 'Mobile Gear',
    description: 'Cables, adapters, phone stands, cases & earphones',
  },
  {
    id: 'Stationery',
    label: 'Stationery',
    shortLabel: 'Stationery',
    description: 'Drafters, geometry kits, drawing boards & lab coats',
  },
  {
    id: 'Other Items',
    label: 'Other Items',
    shortLabel: 'Other Items',
    description: 'Hostel essentials, cycle gear & useful campus tools',
  },
];

export const CONDITIONS = ['New', 'Like New', 'Good', 'Used'];

export const PRODUCT_STATUS = {
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  SOLD: 'SOLD',
};

export const ORDER_STATUS = {
  PENDING: 'Pending Seller Confirmation',
  ACCEPTED: 'Accepted',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const CAMPUS_PICKUP_LOCATIONS = [
  'RVCE Main Canteen',
  'Mingos Food Court',
  'RVCE Central Library Entrance',
  'IEM Auditorium Porch',
  'CSE / ISE Department Quadrangle',
  'ECE / EEE Department Block',
  'Mechanical / Civil Quadrangle',
  'RVCE Hostel Gate (Cauvery / Krishna)',
  'RVCE Main Gate Security Desk',
];

export const REPORT_REASONS = [
  'Prohibited or unsafe item',
  'Misleading description or fake photos',
  'Overpriced / suspicious listing',
  'Duplicate or spam listing',
  'Non-campus commercial promotion',
  'Other policy violation',
];

export function isValidRVCEEmail(email) {
  return RVCE_EMAIL_REGEX.test((email || '').trim());
}

export function isValidPhone(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function formatPrice(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(timestamp) {
  if (!timestamp) return 'Just now';
  try {
    const date =
      typeof timestamp.toDate === 'function'
        ? timestamp.toDate()
        : timestamp instanceof Date
          ? timestamp
          : new Date(timestamp);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return 'Recent';
  }
}

export function formatDateTime(timestamp) {
  if (!timestamp) return 'Just now';
  try {
    const date =
      typeof timestamp.toDate === 'function'
        ? timestamp.toDate()
        : timestamp instanceof Date
          ? timestamp
          : new Date(timestamp);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'Recent';
  }
}
