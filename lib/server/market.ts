import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import { setMarketResolver, type Market } from '@/lib/market';

const store = new AsyncLocalStorage<Market>();
setMarketResolver(() => store.getStore() || 'vn');

export const inMarket = <T>(market: Market, fn: () => T): T => store.run(market, fn);

/** Giao diện gửi header; link tải file thì gửi tham số ?market=. */
export const marketOf = (req: Request): Market =>
  (req.headers.get('x-market') || new URL(req.url).searchParams.get('market')) === 'global' ? 'global' : 'vn';
