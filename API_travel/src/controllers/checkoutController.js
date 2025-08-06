// controllers/checkoutController.js

import mongoose from 'mongoose';
import Room from '../model/Phong.js';
import Cabin from '../model/Cabin.js';
import Car from '../model/Car.js';
import Flight from '../model/MayBay.js';
import Promo from '../model/khuyenMai.js';
import User from '../model/KhachHang.js'
import Tour from '../model/Tour.js'; 
export const previewCheckout1 = async (req, res) => {
  try {
    const { selectedIds } = req.body;
console.log("Tessss", req.body);
    const rooms = await Room.find({ _id: { $in: selectedIds } });
    const cabins = await Cabin.find({ _id: { $in: selectedIds } });
    const cars = await Car.find({ _id: { $in: selectedIds } });
    const flights = await Flight.find({ idflight: { $in: selectedIds } });
    const tours = await Tour.find({ _id: { $in: selectedIds } }); 

    res.status(200).json({
      rooms,
      cabins,
      cars,
      flights,
      tours, 
    });
  } catch (error) {
    console.error('Error previewing checkout:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};

 export const previewCheckout = async (req, res) => {
  try {
    const {
      selectedIds,
      paymentMethod,
      totalPrice,
      userId,
      promoCode,
      itemPromos,
    } = req.body;
    if (!selectedIds || !Array.isArray(selectedIds) || selectedIds.length === 0) {
      return res.status(400).json({ message: 'Danh sách selectedIds không hợp lệ hoặc rỗng' });
    }
    if (!paymentMethod) {
      return res.status(400).json({ message: 'Phương thức thanh toán không được cung cấp' });
    }
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'userId không hợp lệ' });
    }
    if (!totalPrice || typeof totalPrice !== 'number' || totalPrice < 0) {
      return res.status(400).json({ message: 'Tổng giá không hợp lệ' });
    }

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    // Fetch items based on selectedIds
    const rooms = await Room.find({ _id: { $in: selectedIds } });
    const cabins = await Cabin.find({ _id: { $in: selectedIds } });
    const cars = await Car.find({ _id: { $in: selectedIds } });
    const flights = await Flight.find({ _id: { $in: selectedIds } });

    // Validate that all selectedIds correspond to valid items
    const foundIds = [
      ...rooms.map((r) => r._id.toString()),
      ...cabins.map((c) => c._id.toString()),
      ...cars.map((c) => c._id.toString()),
      ...flights.map((f) => f._id.toString()),
    ];
    const invalidIds = selectedIds.filter((id) => !foundIds.includes(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({ message: `Các ID không hợp lệ: ${invalidIds.join(', ')}` });
    }

    // Validate payment method
    const validPaymentMethods = ['Tiền mặt', 'VNPay', 'MoMo'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({ message: 'Phương thức thanh toán không được hỗ trợ' });
    }

    // Validate promoCode (if provided)
    let globalDiscountRate = 0;
    if (promoCode) {
      const promo = await Promo.findOne({ tenKhuyenMai: promoCode });
      if (!promo) {
        return res.status(400).json({ message: 'Mã khuyến mãi không hợp lệ' });
      }
      if (promo.ngayKetThuc < new Date()) {
        return res.status(400).json({ message: 'Mã khuyến mãi đã hết hạn' });
      }
      globalDiscountRate = promo.phanTramGiam / 100;
    }

    // Validate itemPromos (if provided)
    const validatedItemPromos = {};
    if (itemPromos && typeof itemPromos === 'object') {
      for (const [itemId, promo] of Object.entries(itemPromos)) {
        if (!promo || !promo.tenKhuyenMai) continue;
        const foundPromo = await Promo.findOne({ tenKhuyenMai: promo.tenKhuyenMai });
        if (!foundPromo) {
          return res.status(400).json({ message: `Mã khuyến mãi không hợp lệ cho item ${itemId}` });
        }
        if (foundPromo.ngayKetThuc < new Date()) {
          return res.status(400).json({ message: `Mã khuyến mãi đã hết hạn cho item ${itemId}` });
        }
        validatedItemPromos[itemId] = foundPromo;
      }
    }

    // ... phần trên giữ nguyên

// Calculate total price with discounts
let calculatedTotal = 0;
const itemDetails = [];

for (const id of selectedIds) {
  let itemPrice = 0;
  let itemType = '';
  let itemName = '';
  let discountRate = (validatedItemPromos[id]?.phanTramGiam || 0) / 100;
  let extraFields = {}; // để thêm pickup/dropoff...

  const room = rooms.find((r) => r._id.toString() === id);
  if (room) {
    itemPrice = room.gia;
    itemType = 'room';
    itemName = room.tenPhong;
    extraFields = {
      ngayNhan: room.ngayNhanPhong ?? null,
      ngayTra: room.ngayTraPhong ?? null,
      soLuongPhong: room.soLuongPhong ?? null,
    };
  } else {
    const cabin = cabins.find((c) => c._id.toString() === id);
    if (cabin) {
      itemPrice = cabin.price;
      itemType = 'cabin';
      itemName = cabin.name;
      extraFields = {
        hang: cabin.hang,
        loaiCabin: cabin.loaiCabin,
      };
    } else {
      const car = cars.find((c) => c._id.toString() === id);
      if (car) {
        itemPrice = car.price;
        itemType = 'car';
        itemName = car.title;
        extraFields = {
          pickupLocation: car.pickupLocation ?? null,
          dropoffLocation: car.dropoffLocation ?? null,
          pickupDate: car.pickupDate ?? null,
          dropoffDate: car.dropoffDate ?? null,
          numberOfGuests: car.numberOfGuests ?? null,
        };
      } else {
        const flight = flights.find((f) => f._id.toString() === id);
        if (flight) {
          itemPrice = flight.ticketPrice;
          itemType = 'flight';
          itemName = flight.airlineName;
          extraFields = {
            flightNumber: flight.flightNumber ?? null,
            departureTime: flight.departureTime ?? null,
            arrivalTime: flight.arrivalTime ?? null,
          };
        }
      }
    }
  }

  const discountedPrice = itemPrice * (1 - discountRate);
  calculatedTotal += discountedPrice;
  itemDetails.push({
    id,
    type: itemType,
    name: itemName,
    originalPrice: itemPrice,
    discountRate: discountRate * 100,
    discountedPrice,
    ...extraFields,
  });
}

    // Apply global promo code discount
    if (globalDiscountRate > 0) {
      calculatedTotal *= (1 - globalDiscountRate);
    }

    // Validate totalPrice from frontend
    if (Math.abs(calculatedTotal - totalPrice) > 0.01) {
      return res.status(400).json({
        message: `Tổng giá không khớp. Dự kiến: ${calculatedTotal}, Nhận được: ${totalPrice}`,
      });
    }

    // Prepare response
    const response = {
      userId,
      paymentMethod,
      totalPrice: calculatedTotal,
      items: itemDetails,
      promoCode: promoCode || null,
      itemPromos: Object.fromEntries(
        Object.entries(validatedItemPromos).map(([id, promo]) => [id, {
          tenKhuyenMai: promo.tenKhuyenMai,
          phanTramGiam: promo.phanTramGiam,
          moTa: promo.moTa,
          dieuKienApDung: promo.dieuKienApDung,
          ngayKetThuc: promo.ngayKetThuc,
        }]),
      ),
      rooms,
      cabins,
      cars,
      flights,
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error previewing checkout:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};

