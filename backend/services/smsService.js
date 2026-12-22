import { env } from '../config/env.js';

/**
 * Modular SMS OTP service.
 * Configure SMS_PROVIDER (e.g. 'msg91', 'fast2sms', 'twilio') and SMS_API_KEY in .env for production delivery.
 * In development without credentials, logs the OTP dispatch event without faking external delivery status.
 */
export const sendOtpSms = async (mobile, otp, purpose = 'verification') => {
  if (!env.sms.apiKey || env.sms.provider === 'console') {
    if (env.nodeEnv !== 'production') {
      console.log(`[SMS:DevConsole] Purpose=${purpose} Mobile=+91${mobile} OTP=${otp}`);
    }
    return { delivered: false, mode: 'console' };
  }
  // Real provider integration hook point — implement HTTP call to chosen SMS gateway with SMS_API_KEY
  return { delivered: false, mode: 'provider_not_implemented' };
};
