const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse } = require('../utils/responseHandler');
const reportService = require('../services/report.service');

const getSalesReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getSalesReport(startDate, endDate);
  return successResponse(res, 200, 'Sales report retrieved', report);
});

const getDailySalesReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getDailySalesReport(startDate, endDate);
  return successResponse(res, 200, 'Daily sales report retrieved', report);
});

const getMonthlySalesReport = asyncWrapper(async (req, res) => {
  const { year } = req.query;
  const report = await reportService.getMonthlySalesReport(year);
  return successResponse(res, 200, 'Monthly sales report retrieved', report);
});

const getSalesBySalesmanReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getSalesBySalesmanReport(startDate, endDate);
  return successResponse(res, 200, 'Sales by salesman report retrieved', report);
});

const getSalesByRouteReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getSalesByRouteReport(startDate, endDate);
  return successResponse(res, 200, 'Sales by route report retrieved', report);
});

const getSalesByProductReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getSalesByProductReport(startDate, endDate);
  return successResponse(res, 200, 'Sales by product report retrieved', report);
});

const getOrdersReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getOrdersReport(startDate, endDate);
  return successResponse(res, 200, 'Orders summary report retrieved', report);
});

const getPaymentsReport = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const report = await reportService.getPaymentsReport(startDate, endDate);
  return successResponse(res, 200, 'Payments summary report retrieved', report);
});

const getDashboardStats = asyncWrapper(async (req, res) => {
  const stats = await reportService.getDashboardStats();
  return successResponse(res, 200, 'Dashboard overview stats retrieved', stats);
});

module.exports = {
  getSalesReport,
  getDailySalesReport,
  getMonthlySalesReport,
  getSalesBySalesmanReport,
  getSalesByRouteReport,
  getSalesByProductReport,
  getOrdersReport,
  getPaymentsReport,
  getDashboardStats
};
