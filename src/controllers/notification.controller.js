const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const notificationService = require('../services/notification.service');

const getUserNotifications = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { notifications, total, unreadCount } = await notificationService.getUserNotifications(req.user._id, page, limit);
  return res.status(200).json({
    success: true,
    message: 'Notifications retrieved',
    data: notifications,
    unreadCount,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: Number(total),
      totalPages: Math.ceil(total / limit) || 1
    }
  });
});

const markAsRead = asyncWrapper(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user._id);
  return successResponse(res, 200, 'Notification marked as read', notification);
});

const markAllAsRead = asyncWrapper(async (req, res) => {
  await notificationService.markAllAsRead(req.user._id);
  return successResponse(res, 200, 'All notifications marked as read');
});

module.exports = {
  getUserNotifications,
  markAsRead,
  markAllAsRead
};
