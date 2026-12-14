import type { Condition, Platform } from '@/types';

export interface UrlParseResult {
  source: string;
  platform: Platform | null;
}

const SITE_MAP: Array<{ pattern: RegExp; source: string; platform: Platform }> = [
  { pattern: /musinsa|usinsa/i, source: '무신사', platform: 'resell' },
  { pattern: /kream/i, source: 'KREAM', platform: 'resell' },
  { pattern: /daangn|karrot/i, source: '당근마켓', platform: 'secondhand' },
  { pattern: /fruitsfamily/i, source: '후르츠패밀리', platform: 'vintage-shop' },
  { pattern: /nike|adidas|uniqlo|muji|zara|hm\.com|spao|top10|topten/i, source: '공식몰', platform: 'official' },
];

export function parseUrl(url: string): UrlParseResult | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (!parsed.hostname.includes('.')) return null;
    const site = SITE_MAP.find(({ pattern }) => pattern.test(parsed.hostname));
    if (site) return { source: site.source, platform: site.platform };
    return { source: parsed.hostname.replace(/^www\./, ''), platform: null };
  } catch {
    return null;
  }
}

const CONDITION_PATTERNS: Array<{ pattern: RegExp; condition: Condition }> = [
  { pattern: /새상품|미개봉|미사용|정가/i, condition: 'new' },
  { pattern: /민트급|민트|상태\s*최상|무결점/i, condition: 'mint' },
  { pattern: /빈티지|레트로|데드스톡|아카이브/i, condition: 'vintage' },
  { pattern: /사용감|중고|착용|에이징/i, condition: 'used' },
];

export interface TextParseResult {
  price: number | null;
  condition: Condition | null;
  material: string | null;
  item: string | null;
}

export function parseDescriptionText(text: string): TextParseResult {
  let price: number | null = null;
  const priceMatches = text.matchAll(/(\d[\d,]*)\s*(만\s*원|원)/g);
  for (const match of priceMatches) {
    let value = Number(match[1].replace(/,/g, ''));
    if (match[2].includes('만')) value *= 10000;
    if (value > 0 && (price === null || value > price)) price = value;
  }

  let condition: Condition | null = null;
  for (const { pattern, condition: c } of CONDITION_PATTERNS) {
    if (pattern.test(text)) {
      condition = c;
      break;
    }
  }

  const parts: string[] = [];
  for (const match of text.matchAll(/([가-힣A-Za-z]+)\s*(\d{1,3})\s*%/g)) {
    const pct = Number(match[2]);
    if (pct > 0 && pct <= 100) parts.push(`${match[1]} ${pct}%`);
  }
  const material = parts.length > 0 ? parts.slice(0, 4).join(' / ') : null;

  const firstLine = text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  const item = firstLine ? firstLine.slice(0, 40) : null;

  return { price, condition, material, item };
}
