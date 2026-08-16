const Notification = require('../models/Notification');

const createNotification = async ({ userId, title, message, type = 'SYSTEM', referenceId = null }) => {
  try {
    return await Notification.create({
      userId,
      title,
      message,
      type,
      referenceId
    });
  } catch (error) {
    console.error(`[Notification Error] ${error.message}`);
  }
};

const getUserNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const notifications = await Notification.find({ userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Notification.countDocuments({ userId });
  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  return { notifications, total, unreadCount };
};

const markAsRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );
};

const markAllAsRead = async (userId) => {
  return await Notification.updateMany({ userId, isRead: false }, { isRead: true });
};

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead
};
