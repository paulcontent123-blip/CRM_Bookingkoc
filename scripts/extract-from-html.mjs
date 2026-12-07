// Tách CSS, SQL schema và dữ liệu demo từ file HTML gốc.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('BookingKOC CRM - VEA Group.html', 'utf8').replace(/\r\n/g, '\n');

const between = (start, end) => {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error('Không tìm thấy đoạn: ' + start);
  return html.slice(a, b);
};

const css = between('<style>\n:root {', '</style>').slice('<style>\n'.length);
const dataSrc = between('const DEMO_KOC = [', '// ═══════════════════════════════════════════\n// STATE');
const ctx = {};
vm.runInNewContext(dataSrc + '\nthis.koc = DEMO_KOC; this.camps = DEMO_CAMPAIGNS;', ctx);
const schema = between('const SCHEMA_SQL = `', '`;\n').slice('const SCHEMA_SQL = `'.length);

// CSS gốc giữ nguyên, phần bổ sung cho bản Next.js nằm ở scripts/extra.css.
const extra = readFileSync('scripts/extra.css', 'utf8');
writeFileSync('app/globals.css', css.trimEnd() + '\n\n' + extra);
writeFileSync('data/koc.json', JSON.stringify(ctx.koc));
writeFileSync('data/campaigns.json', JSON.stringify(ctx.camps));
writeFileSync('supabase/schema.sql', schema + '\n');
console.log(`KOC: ${ctx.koc.length}, campaigns: ${ctx.camps.length}`);
