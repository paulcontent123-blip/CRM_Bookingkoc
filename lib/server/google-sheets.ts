import 'server-only';
import { importPKCS8, SignJWT } from 'jose';
import Papa from 'papaparse';
import { HttpError } from './api';

export interface SheetCell { text: string; link?: string }
export interface SheetTab { title: string; rows: SheetCell[][] }

/** Khi gộp nhiều tab: chỉ đọc các tab này, tab TRACKING được ưu tiên. */
const WANTED_TABS = /tracking|báo phí/i;
export const PRIORITY_TAB = /tracking/i;

const email = () => process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() || '';
const privateKey = () => process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim() || '';

const request = (url: string, init?: RequestInit) => fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000), ...init })
  .catch(() => { throw new HttpError(502, 'Không kết nối được Google Sheets, hãy thử lại.'); });

export const hasServiceAccount = () => !!(email() && privateKey());

export async function accessToken(scope = 'https://www.googleapis.com/auth/spreadsheets.readonly') {
  const key = await importPKCS8(privateKey(), 'RS256')
    .catch(() => { throw new HttpError(500, 'GOOGLE_PRIVATE_KEY không đúng định dạng.'); });
  const assertion = await new SignJWT({ scope })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(email()).setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('5m')
    .sign(key);
  const res = await request('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!res.ok) throw new HttpError(500, 'Google từ chối tài khoản dịch vụ, hãy kiểm tra email và khoá trong .env.');
  return (await res.json()).access_token as string;
}

interface ApiCell { formattedValue?: string; hyperlink?: string; chipRuns?: { chip?: { richLinkProperties?: { uri?: string } } }[] }
interface ApiBook { sheets?: { properties: { sheetId: number; title: string }; data?: { rowData?: { values?: ApiCell[] }[] }[] }[] }

const toCell = (c: ApiCell): SheetCell => ({
  text: c.formattedValue ?? '',
  link: c.chipRuns?.find((r) => r.chip?.richLinkProperties?.uri)?.chip?.richLinkProperties?.uri ?? c.hyperlink,
});

/** Đọc bằng tài khoản dịch vụ: sheet để "Hạn chế", lấy được cả link của smart chip Drive. */
async function readWithApi(id: string, gid?: string): Promise<SheetTab[]> {
  const headers = { authorization: `Bearer ${await accessToken()}` };
  const get = async (query: URLSearchParams): Promise<ApiBook> => {
    const res = await request(`https://sheets.googleapis.com/v4/spreadsheets/${id}?${query}`, { headers });
    if (res.status === 403 || res.status === 404) throw new HttpError(400, `Không đọc được sheet. Hãy chia sẻ sheet (quyền Người xem) cho ${email()}.`);
    if (!res.ok) throw new HttpError(502, `Google Sheets báo lỗi ${res.status}, hãy thử lại.`);
    return res.json();
  };
  const all = (await get(new URLSearchParams({ fields: 'sheets(properties(sheetId,title))' }))).sheets || [];
  const wanted = all.filter((s) => WANTED_TABS.test(s.properties.title.normalize('NFC')));
  const chosen = wanted.length ? wanted : [all.find((s) => String(s.properties.sheetId) === gid) ?? all[0]].filter(Boolean);
  // Chỉ tải đúng các tab cần dùng.
  const query = new URLSearchParams({ fields: 'sheets(properties(sheetId,title),data(rowData(values(formattedValue,hyperlink,chipRuns))))' });
  for (const s of chosen) query.append('ranges', `'${s.properties.title.replace(/'/g, "''")}'`);
  return ((await get(query)).sheets || []).map((s) => ({
    title: s.properties.title,
    rows: (s.data?.[0]?.rowData || []).map((r) => (r.values || []).map(toCell)),
  }));
}

/** Chưa cấu hình tài khoản dịch vụ: chỉ đọc được một tab của sheet mở công khai. */
async function readPublic(id: string, gid?: string): Promise<SheetTab[]> {
  const res = await request(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? `&gid=${gid}` : ''}`);
  if (!res.ok || !res.headers.get('content-type')?.includes('text/csv')) {
    throw new HttpError(400, 'Không đọc được sheet. Hãy mở quyền "Bất kỳ ai có đường liên kết" (Người xem), hoặc cấu hình tài khoản dịch vụ Google.');
  }
  const text = await res.text();
  if (text.length > 3_000_000) throw new HttpError(400, 'Sheet quá lớn (tối đa khoảng 3 MB).');
  const { data } = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy' });
  return [{ title: '', rows: data.map((r) => r.map((v) => ({ text: v }))) }];
}

/** Nhận mọi dạng link Google Sheets; chỉ gọi Google với ID đã tách ra. */
export async function readSpreadsheet(url: string) {
  const id = url.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/)?.[1];
  if (!id) throw new HttpError(400, 'Đây không phải link Google Sheets (https://docs.google.com/spreadsheets/d/...).');
  const gid = url.match(/[?#&]gid=(\d+)/)?.[1];
  const useApi = !!(email() && privateKey());
  return { useApi, tabs: useApi ? await readWithApi(id, gid) : await readPublic(id, gid) };
}
