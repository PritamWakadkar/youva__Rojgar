import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { emitToUser, emitToAdmins } from '../config/socket.js';

export const createNotification = async ({
  userId,
  title,
  message,
  type = 'SYSTEM',
  link = '',
  metadata = {},
}) => {
  try {
    const doc = await Notification.create({
      userId,
      title,
      message,
      type,
      link,
      metadata,
    });
    emitToUser(userId, 'notification:new', doc);
    return doc;
  } catch (err) {
    console.error('[Notification] create failed:', err.message);
    return null;
  }
};

export const notifyAdmins = async ({ title, message, type = 'ADMIN', link = '/admin', metadata = {} }) => {
  try {
    const admins = await User.find({ role: 'ADMIN', isBlocked: false }).select('_id');
    const docs = await Promise.all(
      admins.map((admin) =>
        Notification.create({
          userId: admin._id,
          title,
          message,
          type,
          link,
          metadata,
        })
      )
    );
    emitToAdmins('admin:alert', { title, message, type, link, createdAt: new Date() });
    return docs;
  } catch (err) {
    console.error('[Notification] admin alert failed:', err.message);
    return [];
  }
};
