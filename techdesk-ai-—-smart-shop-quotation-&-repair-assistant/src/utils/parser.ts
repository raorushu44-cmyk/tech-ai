import {
  AlertCode,
  CatalogItem,
  CompatibilityAlert,
  QuoteLineItem,
  SHOP_CATALOG,
} from '../data/catalog';

const HINGLISH_NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  ek: 1,
  single: 1,
  two: 2,
  do: 2,
  pair: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  chaar: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  six: 6,
  che: 6,
  chhe: 6,
  seven: 7,
  saat: 7,
  eight: 8,
  aath: 8,
  nine: 9,
  nau: 9,
  ten: 10,
  das: 10,
};

const CATALOG_MAP = new Map<string, CatalogItem>(
  SHOP_CATALOG.map((item) => [item.id, item])
);

function makeLineId(prefix: string, index: number): string {
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

function extractQuantityFromClause(clause: string, itemKeywordsRegex: RegExp): number {
  const lower = clause.toLowerCase();

  // Look for digits or Hinglish numbers immediately preceding the keyword phrase
  const matchBefore = lower.match(
    new RegExp(
      `(?:^|\\s)(\\d{1,3}|ek|do|teen|char|chaar|paanch|panch|che|chhe|saat|aath|nau|das|one|two|three|four|five|six|seven|eight|nine|ten)\\s+(?:[a-z0-9\\-\\.]+\\s+){0,3}?(?:${itemKeywordsRegex.source})`,
      'i'
    )
  );

  if (matchBefore?.[1]) {
    const token = matchBefore[1].toLowerCase();
    if (/^\d+$/.test(token)) {
      const parsed = parseInt(token, 10);
      if (parsed > 0 && parsed <= 500) return parsed;
    }
    if (HINGLISH_NUMBERS[token]) {
      return HINGLISH_NUMBERS[token];
    }
  }

  // Fallback: e.g. "pendrives 2" or "qty 3"
  const matchQtyToken = lower.match(/\bqty[:\s-]*(\d{1,3})\b/i);
  if (matchQtyToken?.[1]) {
    const parsed = parseInt(matchQtyToken[1], 10);
    if (parsed > 0 && parsed <= 500) return parsed;
  }

  // Generic leading number in a short clause (ignoring spec numbers like 256gb, 512gb, 65w, 64gb, 1tb)
  const sanitized = lower
    .replace(/\b(256|512|64|128|65|45|90|1200)\s*(gb|tb|w|watt|watts|mm)?\b/gi, ' ')
    .replace(/\b1\s*tb\b/gi, ' ')
    .replace(/\bi[3579]\b/gi, ' ');

  const leadingNum = sanitized.match(/\b(\d{1,2})\b/);
  if (leadingNum?.[1]) {
    const parsed = parseInt(leadingNum[1], 10);
    if (parsed > 0 && parsed <= 100) return parsed;
  }

  return 1;
}

export function computeCompatibilityAlerts(
  inquiryText: string,
  items: QuoteLineItem[]
): CompatibilityAlert[] {
  const lower = inquiryText.toLowerCase();
  const itemNames = items.map((i) => i.name.toLowerCase()).join(' ');
  const combined = `${lower} ${itemNames}`;
  const alerts: CompatibilityAlert[] = [];
  const seen = new Set<AlertCode>();

  // 1. SSD without SATA/NVMe specified in inquiry
  const mentionsSsdInText = /\bssd\b/i.test(lower);
  const hasSsdInItems = items.some(
    (i) => i.catalogId === 'ssd-256' || i.catalogId === 'ssd-512' || /\bssd\b/i.test(i.name)
  );
  const specifiesSsdInterface = /\b(nvme|sata|m\.2|m2|2\.5)\b/i.test(lower);
  if ((mentionsSsdInText || hasSsdInItems) && !specifiesSsdInterface && !seen.has('ssd')) {
    seen.add('ssd');
    alerts.push({
      code: 'ssd',
      title: 'Confirm SSD Interface',
      message: 'Confirm M.2 NVMe vs 2.5-inch SATA slot.',
    });
  }

  // 2. Charger without both pin type & wattage specified
  const mentionsCharger = /\b(charger|adapter|power\s*brick)\b/i.test(combined);
  const specifiesPin =
    /\b(blue\s*pin|4\.5\s*mm|7\.4\s*mm|type[\s-]*c|usb[\s-]*c|square\s*pin|barrel|pin\s*size|thin\s*pin|big\s*pin)\b/i.test(
      lower
    );
  const specifiesWattage = /\b(\d{2,3}\s*w|watt)\b/i.test(lower);
  if (mentionsCharger && !(specifiesPin && specifiesWattage) && !seen.has('charger')) {
    seen.add('charger');
    alerts.push({
      code: 'charger',
      title: 'Verify Charger Connector & Wattage',
      message: 'Verify pin size (4.5mm blue pin / Type-C / square pin) and wattage.',
    });
  }

  // 3. Battery mentioned
  const mentionsBattery = /\bbattery\b/i.test(combined);
  if (mentionsBattery && !seen.has('battery')) {
    seen.add('battery');
    alerts.push({
      code: 'battery',
      title: 'Check Exact Laptop Model',
      message: 'Check exact laptop model number on back cover.',
    });
  }

  // 4. Cable mentioned
  const mentionsCable = /\b(cable|cables|hdmi|lan\s*cable|cat6|usb[\s-]*c\s*cable)\b/i.test(combined);
  if (mentionsCable && !seen.has('cable')) {
    seen.add('cable');
    alerts.push({
      code: 'cable',
      title: 'Confirm Cable Specification',
      message: 'Confirm cable type (HDMI, LAN Cat6, or USB-C).',
    });
  }

  return alerts;
}

export function parseInquiryWithRules(inquiryText: string): {
  items: QuoteLineItem[];
  alerts: CompatibilityAlert[];
} {
  const raw = inquiryText.trim();
  if (!raw) {
    return { items: [], alerts: [] };
  }

  // Split into clauses on comma, newline, plus, ampersand, "aur", "and"
  const clauses = raw
    .split(/(?:,|\n|\+|&|\baur\b|\band\b|\bwith\b)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const mergedQuantities = new Map<string, number>();

  const addCatalogItem = (catalogId: string, qty: number) => {
    const existing = mergedQuantities.get(catalogId) ?? 0;
    mergedQuantities.set(catalogId, existing + Math.max(1, qty));
  };

  for (const clause of clauses) {
    const lower = clause.toLowerCase();

    // Check refurbished laptop first (so "256GB SSD" inside laptop spec isn't double counted)
    const isRefurbLaptop =
      /\b(refurbished|second[\s-]*hand|used|purana)\b.*\b(laptop|i5|i3|i7)\b/i.test(lower) ||
      /\bi5\s+laptop\b/i.test(lower);

    if (isRefurbLaptop) {
      const qty = extractQuantityFromClause(clause, /(?:refurbished|second[\s-]*hand|used|i5|laptop)/);
      addCatalogItem('laptop-refurb-i5', qty);
      continue;
    }

    // Check SSDs
    if (/\b512\s*gb\b/i.test(lower) && /\bssd\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:512\s*gb\s*)?ssd/);
      addCatalogItem('ssd-512', qty);
    } else if (/\b256\s*gb\b/i.test(lower) && /\bssd\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:256\s*gb\s*)?ssd/);
      addCatalogItem('ssd-256', qty);
    } else if (/\bssd\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /ssd/);
      addCatalogItem('ssd-256', qty);
    }

    // 1TB HDD
    if (/\b(hdd|hard\s*disk|hard\s*drive|1\s*tb)\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:hdd|hard\s*disk|hard\s*drive|1\s*tb)/);
      addCatalogItem('hdd-1tb', qty);
    }

    // Battery
    if (/\bbattery\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /battery/);
      addCatalogItem('battery-laptop', qty);
    }

    // Charger / Adapter
    if (/\b(charger|adapter|power\s*brick)\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:charger|adapter|power\s*brick)/);
      addCatalogItem('charger-65w', qty);
    }

    // Wireless Keyboard & Mouse Combo
    if (
      (/\bwireless\b/i.test(lower) && /\b(keyboard|mouse|combo)\b/i.test(lower)) ||
      /\bkeyboard\s*(?:&|and)?\s*mouse\b/i.test(lower)
    ) {
      const qty = extractQuantityFromClause(clause, /(?:wireless|keyboard|mouse|combo)/);
      addCatalogItem('kb-mouse-wireless', qty);
    } else if (/\bmouse\b/i.test(lower)) {
      // Wired USB Optical Mouse
      const qty = extractQuantityFromClause(clause, /(?:wired\s*)?(?:usb\s*)?(?:optical\s*)?mouse/);
      addCatalogItem('mouse-wired', qty);
    }

    // Pendrive
    if (/\b(pendrive|pen\s*drive|flash\s*drive|usb\s*drive)\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:pendrives?|pen\s*drives?|flash\s*drives?)/);
      addCatalogItem('pendrive-64gb', qty);
    }

    // Wi-Fi Router
    if (/\b(router|wi[\s-]*fi|ac1200)\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:dual\s*band\s*)?(?:wi[\s-]*fi\s*)?router/);
      addCatalogItem('router-ac1200', qty);
    }

    // Cables (HDMI / Cat6 LAN / USB-C)
    if (/\b(cables?|hdmi|cat6|lan\s*cables?|usb[\s-]*c\s*cables?)\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:lan\s*)?(?:hdmi\s*)?(?:cat6\s*)?cables?/);
      addCatalogItem('cable-multi', qty);
    }

    // Printer
    if (/\b(printer|inkjet)\b/i.test(lower)) {
      const qty = extractQuantityFromClause(clause, /(?:inkjet\s*)?printers?/);
      addCatalogItem('printer-inkjet', qty);
    }

    // General Service / Thermal Paste / Heating / Slow
    if (
      /\b(general\s*service|service|thermal\s*paste|cleaning|dust|overheating|heating|slow\s*chal|hang\s*ho)\b/i.test(
        lower
      )
    ) {
      // Avoid duplicate service line if multiple clauses describe symptom + explicit service
      if (!mergedQuantities.has('service-cleaning')) {
        addCatalogItem('service-cleaning', 1);
      }
    }
  }

  const items: QuoteLineItem[] = [];
  let idx = 0;
  for (const [catalogId, qty] of mergedQuantities.entries()) {
    const catItem = CATALOG_MAP.get(catalogId);
    if (catItem) {
      items.push({
        id: makeLineId(catalogId, idx++),
        catalogId: catItem.id,
        name: catItem.name,
        qty,
        unitPrice: catItem.unitPrice,
      });
    }
  }

  const alerts = computeCompatibilityAlerts(raw, items);
  return { items, alerts };
}
