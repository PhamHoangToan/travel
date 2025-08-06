// utils/axiosInstance.ts
import axios from "axios";

export const axiosInstance = axios.create({
  baseURL: "http://192.168.1.233:3001/api",
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); // luôn lấy token mới nhất
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
