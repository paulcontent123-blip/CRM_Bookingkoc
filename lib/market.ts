/** Hai thị trường dùng chung giao diện, dữ liệu tách riêng: 'vn' và 'global'. */
export type Market = 'vn' | 'global';

const fromBrowser: Market = typeof window !== 'undefined' && window.localStorage.getItem('market') === 'global' ? 'global' : 'vn';
let resolver: () => Market = () => fromBrowser;

/** Máy chủ đăng ký cách xác định thị trường của từng request. */
export const setMarketResolver = (fn: () => Market) => { resolver = fn; };
export const currentMarket = (): Market => resolver();
export const currencyCode = () => (currentMarket() === 'global' ? 'USD' : 'VND');

export function switchMarket(market: Market) {
  window.localStorage.setItem('market', market);
  // Tải lại cả trang để không còn dữ liệu của thị trường cũ trên màn hình.
  window.location.assign('/dashboard');
}
