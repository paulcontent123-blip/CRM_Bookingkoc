import 'server-only';
import { v2 as cloudinary } from 'cloudinary';
import { config } from './config';

/** Tạo chữ ký để trình duyệt upload thẳng lên Cloudinary (secret không rời máy chủ). */
export function signUpload(subfolder: 'avatars' | 'documents' | 'templates') {
  const { cloudName, apiKey, apiSecret, folder } = config.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) throw new Error('Chưa cấu hình Cloudinary.');
  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder: `${folder}/${subfolder}` };
  return { ...params, cloudName, apiKey, signature: cloudinary.utils.api_sign_request(params, apiSecret) };
}

// Lưu ý: hợp đồng / BBNT cần upload dạng riêng tư (type: 'authenticated'), làm ở bước backend.
