// Tạo tài khoản (hoặc đặt lại mật khẩu).  npm run create:admin
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

let muted = false;
const output = new Writable({ write(chunk, _enc, cb) { if (!muted) process.stdout.write(chunk); cb(); } });
const rl = createInterface({ input: process.stdin, output, terminal: true });
const ask = (q, hidden = false) => new Promise((resolve) => {
  rl.question(q, (a) => { if (hidden) process.stdout.write('\n'); muted = false; resolve(a.trim()); });
  muted = hidden;
});

const email = (await ask('Email: ')).toLowerCase();
const name = await ask('Tên hiển thị: ');
const role = (await ask('Quyền (admin / koc_campaign) [admin]: ')) || 'admin';
const password = await ask('Mật khẩu (ít nhất 8 ký tự, không hiện khi gõ): ', true);
const again = await ask('Nhập lại mật khẩu: ', true);
rl.close();

if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Email không hợp lệ');
if (!['admin', 'koc_campaign'].includes(role)) throw new Error('Quyền không hợp lệ');
if (password.length < 8) throw new Error('Mật khẩu quá ngắn');
if (password !== again) throw new Error('Hai lần nhập không khớp');

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { error } = await db.from('users').upsert(
  { email, name: name || email, role, password_hash: await bcrypt.hash(password, 10), active: true },
  { onConflict: 'email' },
);
if (error) throw new Error(error.message);
console.log(`Đã lưu tài khoản ${email} (quyền ${role}).`);
