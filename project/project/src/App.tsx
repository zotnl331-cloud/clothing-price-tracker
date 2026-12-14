import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Plus, X, Shirt, ExternalLink } from 'lucide-react';
import type { Condition, Listing, Platform } from '@/types';
import { CONDITIONS, CONDITION_LABELS, PLATFORMS, PLATFORM_LABELS, formatPrice } from '@/types';
import { SAMPLE_LISTINGS } from '@/data/sampleListings';

const STORAGE_KEY = 'clothing-market-listings-v1';

function loadListings(): Listing[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Listing[];
    }
  } catch {
    // fallback to sample data
  }
  return SAMPLE_LISTINGS;
}

type SortOrder = 'high' | 'low';

interface Dashboard {
  max: number | null;
  avg: number | null;
  min: number | null;
  count: number;
}

export default function App() {
  const [listings, setListings] = useState<Listing[]>(loadListings);
  const [query, setQuery] = useState('');
  const [conditionFilter, setConditionFilter] = useState<Condition | 'all'>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('high');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
    } catch {
      // storage unavailable, skip persistence
    }
  }, [listings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = listings.filter((l) => {
      if (conditionFilter !== 'all' && l.condition !== conditionFilter) return false;
      if (q && !`${l.brand} ${l.item}`.toLowerCase().includes(q)) return false;
      return true;
    });
    result.sort((a, b) => (sortOrder === 'high' ? b.price - a.price : a.price - b.price));
    return result;
  }, [listings, query, conditionFilter, sortOrder]);

  const dashboard: Dashboard = useMemo(() => {
    if (filtered.length === 0) return { max: null, avg: null, min: null, count: 0 };
    const prices = filtered.map((l) => l.price);
    return {
      max: Math.max(...prices),
      avg: Math.round(prices.reduce((s, p) => s + p, 0) / prices.length),
      min: Math.min(...prices),
      count: filtered.length,
    };
  }, [filtered]);

  const resetData = useCallback(() => {
    setListings(SAMPLE_LISTINGS);
  }, []);

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 font-sans">
      <Header />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          conditionFilter={conditionFilter}
          onConditionChange={setConditionFilter}
          sortOrder={sortOrder}
          onSortChange={setSortOrder}
          onOpenForm={() => setShowForm(true)}
        />
        <DashboardCards dashboard={dashboard} onReset={resetData} />
        <ListingList listings={filtered} />
      </main>
      {showForm && (
        <AddListingModal
          onClose={() => setShowForm(false)}
          onSubmit={(l) => {
            setListings((prev) => [l, ...prev]);
            setShowForm(false);
          }}
        />
      )}
    </div>
  );
}

function Header() {
  return (
    <header className="bg-white border-b border-neutral-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-neutral-900 text-white flex items-center justify-center rounded-sm">
            <SlidersHorizontal size={18} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">의류 시세 비교</h1>
            <p className="text-xs text-neutral-500">브랜드별 실거래 시세를 한눈에</p>
          </div>
        </div>
        <span className="hidden sm:inline-block text-xs text-neutral-400">MVP 베타</span>
      </div>
    </header>
  );
}

const CONDITION_FILTERS: Array<{ value: Condition | 'all'; label: string }> = [
  { value: 'all', label: '전체' },
  ...CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] })),
];

function SearchFilterBar({
  query,
  onQueryChange,
  conditionFilter,
  onConditionChange,
  sortOrder,
  onSortChange,
  onOpenForm,
}: {
  query: string;
  onQueryChange: (v: string) => void;
  conditionFilter: Condition | 'all';
  onConditionChange: (v: Condition | 'all') => void;
  sortOrder: SortOrder;
  onSortChange: (v: SortOrder) => void;
  onOpenForm: () => void;
}) {
  return (
    <section className="mt-6 bg-white border border-neutral-200 rounded-lg p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="브랜드 또는 품목명 검색 (예: 코트, 스니커즈, 니트, 빈티지 자켓)"
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md bg-neutral-50 focus:bg-white focus:border-neutral-900 focus:outline-none transition-colors"
          />
        </div>
        <select
          value={sortOrder}
          onChange={(e) => onSortChange(e.target.value as SortOrder)}
          className="text-sm border border-neutral-300 rounded-md px-3 py-2.5 bg-neutral-50 focus:bg-white focus:border-neutral-900 focus:outline-none transition-colors"
        >
          <option value="high">가격 높은 순 (고가·고품질순)</option>
          <option value="low">가격 낮은 순 (가성비·저가순)</option>
        </select>
        <button
          onClick={onOpenForm}
          className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-neutral-900 text-white rounded-md hover:bg-neutral-700 active:scale-[0.98] transition-all whitespace-nowrap"
        >
          <Plus size={16} />
          시세 등록
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {CONDITION_FILTERS.map(({ value, label }) => {
          const active = conditionFilter === value;
          return (
            <button
              key={value}
              onClick={() => onConditionChange(value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                active
                  ? 'bg-neutral-900 text-white border-neutral-900'
                  : 'bg-white text-neutral-600 border-neutral-300 hover:border-neutral-900 hover:text-neutral-900'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DashboardCards({
  dashboard,
  onReset,
}: {
  dashboard: Dashboard;
  onReset: () => void;
}) {
  const { max, avg, min, count } = dashboard;
  const items = [
    { label: '최고가 (최상/새상품 기준)', value: max ? formatPrice(max) : '-', highlight: false },
    { label: '평균 시세', value: avg ? formatPrice(avg) : '-', highlight: true },
    { label: '최저가 (가성비 중고 기준)', value: min ? formatPrice(min) : '-', highlight: false },
    { label: '검색된 매물 수', value: count ? `${count}건` : '-', highlight: false },
  ];

  return (
    <section className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map(({ label, value, highlight }) => (
        <div
          key={label}
          className={`p-4 rounded-lg border ${
            highlight
              ? 'bg-neutral-900 text-white border-neutral-900'
              : 'bg-white border-neutral-200'
          }`}
        >
          <p className={`text-xs ${highlight ? 'text-neutral-400' : 'text-neutral-500'}`}>{label}</p>
          <p className="mt-2 text-lg sm:text-xl font-bold tracking-tight">{value}</p>
        </div>
      ))}
      <div className="col-span-2 lg:col-span-4 flex justify-end">
        <button
          onClick={onReset}
          className="text-xs text-neutral-400 hover:text-neutral-900 underline underline-offset-2 transition-colors"
        >
          샘플 데이터로 초기화
        </button>
      </div>
    </section>
  );
}

function ListingList({ listings }: { listings: Listing[] }) {
  if (listings.length === 0) {
    return (
      <section className="mt-4 bg-white border border-neutral-200 rounded-lg p-10 text-center">
        <p className="text-sm text-neutral-500">검색 조건에 맞는 매물이 없습니다.</p>
        <p className="mt-1 text-xs text-neutral-400">검색어나 상태 필터를 바꿔보세요.</p>
      </section>
    );
  }

  return (
    <section className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </section>
  );
}

function ListingCard({ listing }: { listing: Listing }) {
  const { brand, item, condition, platform, price, material, memo } = listing;
  return (
    <article className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col gap-3 hover:border-neutral-900 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">{brand}</p>
          <h3 className="text-sm font-bold mt-0.5 truncate">{item}</h3>
        </div>
        <p className="text-base font-bold whitespace-nowrap">{formatPrice(price)}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <ConditionBadge condition={condition} />
        <PlatformBadge platform={platform} />
      </div>
      {material && (
        <p className="flex items-center gap-1.5 text-xs text-neutral-600">
          <Shirt size={13} className="text-neutral-400 shrink-0" />
          <span className="truncate">{material}</span>
        </p>
      )}
      <p className="text-xs text-neutral-500 leading-relaxed">{memo}</p>
      {listing.url && (
        <a
          href={listing.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-900 border border-neutral-300 rounded-md px-2.5 py-1.5 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-colors self-start"
        >
          <ExternalLink size={12} />
          상품 페이지 보기
        </a>
      )}
    </article>
  );
}

function ConditionBadge({ condition }: { condition: Condition }) {
  const label = CONDITION_LABELS[condition];
  const styles: Record<Condition, string> = {
    new: 'bg-neutral-900 text-white',
    mint: 'bg-neutral-100 text-neutral-900 border border-neutral-900',
    used: 'bg-neutral-100 text-neutral-600 border border-neutral-300',
    vintage: 'bg-neutral-100 text-neutral-500 border border-dashed border-neutral-400',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded-full ${styles[condition]}`}>
      {label}
    </span>
  );
}

function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span className="inline-flex px-2 py-0.5 text-[11px] font-medium rounded-full bg-neutral-50 text-neutral-500 border border-neutral-200">
      {PLATFORM_LABELS[platform]}
    </span>
  );
}

function AddListingModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (l: Listing) => void;
}) {
  const [brand, setBrand] = useState('');
  const [item, setItem] = useState('');
  const [condition, setCondition] = useState<Condition>('new');
  const [platform, setPlatform] = useState<Platform>('official');
  const [price, setPrice] = useState('');
  const [material, setMaterial] = useState('');
  const [url, setUrl] = useState('');
  const [memo, setMemo] = useState('');
  const [urlNotice, setUrlNotice] = useState<string | null>(null);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    setUrlNotice(null);
    const result = parseUrl(value);
    if (!result) return;
    if (result.platform) setPlatform(result.platform);
    setUrlNotice(`판매처를 '${result.source}'(으)로 자동 선택했습니다.`);
  };

  const handlePasteText = (text: string) => {
    if (!text.trim()) return;
    const parsed = parseDescriptionText(text);
    if (parsed.item && !item.trim()) setItem(parsed.item);
    if (parsed.price !== null) setPrice(String(parsed.price));
    if (parsed.condition) setCondition(parsed.condition);
    if (parsed.material && !material.trim()) setMaterial(parsed.material);
    if (!parsed.price && !parsed.condition && !parsed.material && !parsed.item) {
      setUrlNotice('붙여넣은 텍스트에서 자동 인식할 정보를 찾지 못했습니다. 직접 입력해 주세요.');
    } else {
      setUrlNotice('붙여넣은 텍스트에서 가격·상태·소재 등을 자동으로 채웠습니다. 직접 확인·수정해 주세요.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(price.replace(/[^\d]/g, ''));
    if (!brand.trim() || !item.trim() || !parsedPrice) return;
    onSubmit({
      id: `user-${Date.now()}`,
      brand: brand.trim(),
      item: item.trim(),
      condition,
      platform,
      price: parsedPrice,
      material: material.trim(),
      url: url.trim() || undefined,
      memo: memo.trim() || '메모 없음',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 sticky top-0 bg-white">
          <h2 className="text-base font-bold">새 매물 등록</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-900 transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <Field label="상품 URL (붙여넣으면 판매처 자동 인식)">
            <input
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="예: https://www.musinsa.com/..."
              className={inputClass}
            />
          </Field>
          <Field label="상품 제목 또는 설명 텍스트 붙여넣기 (선택)">
            <textarea
              onPaste={(e) => {
                const text = e.clipboardData.getData('text');
                if (text) handlePasteText(text);
              }}
              onChange={(e) => handlePasteText(e.target.value)}
              rows={3}
              placeholder="상품 페이지의 제목·설명을 통째로 붙여넣으면 가격, 상태, 소재를 자동으로 채웁니다"
              className={inputClass + ' resize-none'}
            />
          </Field>
          {urlNotice && (
            <p className="-mt-2 text-xs text-neutral-500 bg-neutral-100 border border-neutral-200 rounded-md px-3 py-2">
              {urlNotice}
            </p>
          )}
          <Field label="브랜드명" required>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="예: 노스페이스"
              className={inputClass}
            />
          </Field>
          <Field label="품목명" required>
            <input
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder="예: 네이비 울 코트"
              className={inputClass}
            />
          </Field>
          <Field label="상태">
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as Condition)}
              className={inputClass}
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>{CONDITION_LABELS[c]}</option>
              ))}
            </select>
          </Field>
          <Field label="판매처">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as Platform)}
              className={inputClass}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>
              ))}
            </select>
          </Field>
          <Field label="가격 (원)" required>
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              inputMode="numeric"
              placeholder="숫자만 입력, 예: 120000"
              className={inputClass}
            />
          </Field>
          <Field label="원단/소재">
            <input
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="예: 울 90% / 캐시미어 10%"
              className={inputClass}
            />
          </Field>
          <Field label="상태 상세 메모">
            <textarea
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              rows={3}
              placeholder="예: 택 달린 새상품, 소매 미세 사용감 등"
              className={inputClass + ' resize-none'}
            />
          </Field>
          <button
            type="submit"
            className="mt-2 w-full py-3 text-sm font-medium bg-neutral-900 text-white rounded-md hover:bg-neutral-700 active:scale-[0.99] transition-all"
          >
            매물 추가하기
          </button>
        </form>
      </div>
    </div>
  );
}

const inputClass =
  'w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md bg-neutral-50 focus:bg-white focus:border-neutral-900 focus:outline-none transition-colors';

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-neutral-600 mb-1.5">
        {label}
        {required && <span className="text-neutral-900"> *</span>}
      </span>
      {children}
    </label>
  );
}
