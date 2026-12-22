import Razorpay from 'razorpay';
import { env } from './env.js';

export const isRazorpayConfigured = Boolean(
  env.razorpay.keyId &&
  env.razorpay.keySecret &&
  !env.razorpay.keyId.includes('your_key_id') &&
  !env.razorpay.keySecret.includes('your_razorpay_key_secret')
);

let instance = null;

export const getRazorpayInstance = () => {
  if (!isRazorpayConfigured) return null;
  if (!instance) {
    instance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return instance;
};
