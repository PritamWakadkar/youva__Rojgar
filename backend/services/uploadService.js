import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import { AppError } from '../utils/helpers.js';

export const uploadImageBuffer = async (buffer, folder = 'youva-rojgar') => {
  if (!isCloudinaryConfigured) {
    throw new AppError(
      'Image upload service (Cloudinary) is not configured. Please set CLOUDINARY_* environment variables.',
      503
    );
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1000, height: 1000, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(new AppError(`Image upload failed: ${error.message}`, 500));
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
};
