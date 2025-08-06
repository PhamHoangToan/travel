import cron from "node-cron";
import { autoLockExpiredHotelOwners } from "../controllers/ChuKhachSan.js";
import { autoLockExpiredYachtOwners } from "../controllers/ChuDuThuyen.js";
import { autoLockExpiredTransportAgencies } from "../controllers/DonViVanChuyen.js";


const runAutoLockTask = async () => {
  console.log("Bắt đầu kiểm tra tài khoản hết hạn hợp đồng...");

  try {
    const [hotelResult, yachtResult, transportResult] = await Promise.all([
      autoLockExpiredHotelOwners(),
      autoLockExpiredYachtOwners(),
      autoLockExpiredTransportAgencies(), 
    ]);

    console.log("Khóa chủ khách sạn:", hotelResult.message);
    console.log("Khóa chủ du thuyền:", yachtResult.message);
    console.log("Khóa đơn vị vận chuyển:", transportResult.message);
  } catch (error) {
    console.error("Lỗi khi tự động khóa tài khoản:", error.message || error);
  }
};


runAutoLockTask();


cron.schedule("0 0 * * *", runAutoLockTask);
