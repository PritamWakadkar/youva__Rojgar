import AdminLog from '../models/AdminLog.js';

export const logAdminAction = async ({ adminId, action, targetType, targetId = null, details = {}, req = null }) => {
  try {
    await AdminLog.create({
      adminId,
      action,
      targetType,
      targetId,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record action:', err.message);
  }
};
