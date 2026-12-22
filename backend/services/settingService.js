import Setting from '../models/Setting.js';
import { env } from '../config/env.js';

export const getPlatformSettings = async () => {
  let setting = await Setting.findOne({ key: 'global' });
  if (!setting) {
    setting = await Setting.create({
      key: 'global',
      platformName: 'Youva Rojgar',
      commissionPercent: env.platformCommissionPercent,
    });
  }
  return setting;
};
