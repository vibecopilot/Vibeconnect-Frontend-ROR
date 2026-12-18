import axiosInstance from "./axiosInstance";

export const getUserOtp = async (id) =>
  axiosInstance.get(`/visitors/get_visitor_by_id.json?id=${id}`);

export const getVisitorDynamicQr = async (id) =>
  axiosInstance.get(`/visitors/dynamic_qr.json?id=${id}`);
