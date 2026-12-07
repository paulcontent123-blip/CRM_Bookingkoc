import 'server-only';

const env = (name: string) => process.env[name]?.trim() || '';

export const config = {
  supabaseUrl: env('SUPABASE_URL'),
  supabaseServiceKey: env('SUPABASE_SERVICE_ROLE_KEY'),
  jwtSecret: env('JWT_SECRET'),
  cloudinary: {
    cloudName: env('CLOUDINARY_CLOUD_NAME'),
    apiKey: env('CLOUDINARY_API_KEY'),
    apiSecret: env('CLOUDINARY_API_SECRET'),
    folder: env('CLOUDINARY_FOLDER') || 'crm-bookingkoc',
  },
};
