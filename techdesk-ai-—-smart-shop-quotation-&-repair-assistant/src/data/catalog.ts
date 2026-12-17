export interface CatalogItem {
  id: string;
  name: string;
  category: 'Storage' | 'Power & Battery' | 'Peripherals' | 'Networking' | 'Cables' | 'Printers' | 'Laptops' | 'Services';
  unitPrice: number;
  sku: string;
  notes?: string;
}

export interface QuoteLineItem {
  id: string;
  catalogId?: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export type AlertCode = 'ssd' | 'charger' | 'battery' | 'cable';

export interface CompatibilityAlert {
  code: AlertCode;
  title: string;
  message: string;
}

export interface SamplePreset {
  id: string;
  label: string;
  inquiry: string;
}

export type JobStatus = 'Received' | 'Part Pending' | 'Ready for Pickup';

export interface RepairJob {
  id: string;
  customerName: string;
  device: string;
  issueSpecs: string;
  estimatedCost: number;
  status: JobStatus;
  createdAt: string;
}

export const SHOP_CATALOG: CatalogItem[] = [
  {
    id: 'ssd-256',
    name: '256GB NVMe/SATA SSD',
    category: 'Storage',
    unitPrice: 2200,
    sku: 'STR-SSD-256',
    notes: 'M.2 NVMe or 2.5" SATA III',
  },
  {
    id: 'ssd-512',
    name: '512GB NVMe SSD',
    category: 'Storage',
    unitPrice: 3800,
    sku: 'STR-SSD-512',
    notes: 'Gen3/Gen4 M.2 2280',
  },
  {
    id: 'hdd-1tb',
    name: '1TB Internal/External HDD',
    category: 'Storage',
    unitPrice: 4200,
    sku: 'STR-HDD-1TB',
    notes: '2.5" SATA / USB 3.0',
  },
  {
    id: 'battery-laptop',
    name: 'Laptop Battery Replacement',
    category: 'Power & Battery',
    unitPrice: 2500,
    sku: 'PWR-BAT-STD',
    notes: 'OEM-grade 3/4/6-cell',
  },
  {
    id: 'charger-65w',
    name: '65W Laptop Charger / Adapter',
    category: 'Power & Battery',
    unitPrice: 1100,
    sku: 'PWR-CHG-65W',
    notes: 'Blue pin / Type-C / Square',
  },
  {
    id: 'kb-mouse-wireless',
    name: 'Wireless Keyboard & Mouse Combo',
    category: 'Peripherals',
    unitPrice: 1250,
    sku: 'PER-WKM-01',
    notes: '2.4GHz nano receiver',
  },
  {
    id: 'mouse-wired',
    name: 'Wired USB Optical Mouse',
    category: 'Peripherals',
    unitPrice: 350,
    sku: 'PER-MSE-USB',
    notes: '1200 DPI plug & play',
  },
  {
    id: 'pendrive-64gb',
    name: '64GB USB 3.0 Pendrive',
    category: 'Storage',
    unitPrice: 550,
    sku: 'STR-PD-64',
    notes: 'High-speed USB 3.0',
  },
  {
    id: 'router-ac1200',
    name: 'Dual-Band Wi-Fi Router AC1200',
    category: 'Networking',
    unitPrice: 1850,
    sku: 'NET-RTR-AC12',
    notes: '2.4GHz + 5GHz dual-band',
  },
  {
    id: 'cable-multi',
    name: 'HDMI / Cat6 LAN / USB-C Cable',
    category: 'Cables',
    unitPrice: 250,
    sku: 'CBL-STD-15M',
    notes: '1.5m–3m braided/shielded',
  },
  {
    id: 'printer-inkjet',
    name: 'All-in-One Inkjet Printer',
    category: 'Printers',
    unitPrice: 11500,
    sku: 'PRT-INK-AIO',
    notes: 'Print, scan & copy Wi-Fi',
  },
  {
    id: 'laptop-refurb-i5',
    name: 'Refurbished Core i5 Laptop (8GB RAM, 256GB SSD)',
    category: 'Laptops',
    unitPrice: 18500,
    sku: 'LTP-REF-I5',
    notes: 'Tested Grade-A business unit',
  },
  {
    id: 'service-cleaning',
    name: 'Laptop General Service & Thermal Paste Cleaning',
    category: 'Services',
    unitPrice: 600,
    sku: 'SRV-CLN-THM',
    notes: 'Fan dust clean + Arctic thermal paste',
  },
];

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'preset-slow-laptop',
    label: 'Laptop Slow + SSD + Charger',
    inquiry:
      'Bhaiya HP laptop bahut slow chal raha hai, ek 512GB SSD lagwana hai, general service aur ek 65W charger bhi chahiye',
  },
  {
    id: 'preset-office-bulk',
    label: 'Office Setup Bulk',
    inquiry:
      'Need 1 dual band wifi router, 4 wireless keyboard mouse combos, 5 lan cables and 1 inkjet printer for office',
  },
  {
    id: 'preset-college-laptop',
    label: 'Second-Hand Laptop + Accessories',
    inquiry:
      'Looking for a refurbished i5 laptop for college, 2 pendrives 64gb and 1 wired mouse',
  },
];

export const INITIAL_REPAIR_JOBS: RepairJob[] = [
  {
    id: 'JOB-1042',
    customerName: 'Rohan Sharma',
    device: 'HP Pavilion 15 (Core i5)',
    issueSpecs: 'Slow boot & heating — 512GB NVMe SSD upgrade + thermal paste cleaning',
    estimatedCost: 4400,
    status: 'Ready for Pickup',
    createdAt: 'Today, 10:30 AM',
  },
  {
    id: 'JOB-1041',
    customerName: 'Priya Verma',
    device: 'Dell Inspiron 3501',
    issueSpecs: 'Swollen battery replacement + 65W pin charger verification',
    estimatedCost: 3600,
    status: 'Part Pending',
    createdAt: 'Yesterday, 4:15 PM',
  },
  {
    id: 'JOB-1040',
    customerName: 'Amit Patel',
    device: 'Lenovo ThinkPad T480 (Refurbished)',
    issueSpecs: '8GB RAM + 256GB SSD check, OS setup & USB-C port inspection',
    estimatedCost: 18500,
    status: 'Received',
    createdAt: 'Yesterday, 11:45 AM',
  },
];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}
