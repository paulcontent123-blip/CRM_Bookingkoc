import 'server-only';

const env = (name: string) => process.env[name]?.trim() || '';

export const config = {
  supabaseUrl: env('SUPABASE_URL'),
  supabaseServiceKey: env('SUPABASE_SERVICE_ROLE_KEY'),
  jwtSecret: env('JWT_SECRET'),
};
