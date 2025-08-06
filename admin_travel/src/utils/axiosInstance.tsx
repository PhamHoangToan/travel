// src/utils/axiosInstance.ts
import axios from 'axios';
import { Config } from '../config';

const token = localStorage.getItem('token');

export const axiosInstance = axios.create({
  baseURL: Config.apiURL,
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
