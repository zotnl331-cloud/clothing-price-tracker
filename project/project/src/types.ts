export type Condition = 'new' | 'mint' | 'used' | 'vintage';

export type Platform =
  | 'official'
  | 'resell'
  | 'secondhand'
  | 'vintage-shop';

export interface Listing {
  id: string;
  brand: string;
  item: string;
  condition: Condition;
  platform: Platform;
  price: number;
  material?: string;
  url?: string;
  memo: string;
}

export const CONDITION_LABELS: Record<Condition, string> = {
  new: '새상품',
  mint: '민트급',
  used: '사용감 있음',
  vintage: '빈티지',
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  official: '공식몰',
  resell: '리셀 플랫폼',
  secondhand: '중고 거래',
  'vintage-shop': '빈티지 샵',
};

export const CONDITIONS: Condition[] = ['new', 'mint', 'used', 'vintage'];
export const PLATFORMS: Platform[] = ['official', 'resell', 'secondhand', 'vintage-shop'];

export function formatPrice(price: number): string {
  return `${price.toLocaleString('ko-KR')}원`;
}
