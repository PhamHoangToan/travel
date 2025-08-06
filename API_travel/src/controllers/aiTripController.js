// controllers/tripController.js
import Car from '../model/Car.js';
import Tour from '../model/Tour.js';
import { KhachSan } from '../model/KhachSan.js';
import MayBay from '../model/MayBay.js';
import Cabin from '../model/Cabin.js';
import DiaDiemDuLich from '../model/DiaDiemDuLich.js';
import ItineraryTemplate from '../model/ItineraryTemplate.js';
import { callTwoAPIsSequentially } from '../services/callApis.js';
import ThanhPho from '../model/ThanhPho.js'; // đảm bảo bạn có model Thành phố

export const generateTripPlan = async (req, res) => {
  try {
    const { userInput } = req.body;

    console.log('Nhận yêu cầu tạo lịch trình với input:', userInput);

    if (!userInput || typeof userInput !== 'string' || userInput.trim() === '') {
      console.warn('Đầu vào không hợp lệ:', userInput);
      return res.status(400).json({ message: 'Thiếu hoặc sai định dạng mô tả từ người dùng.' });
    }

    console.log('Đang truy vấn dữ liệu từ MongoDB...');
    const [cars, tours, hotels, flights, cabins, destinations, itineraryTemplates, cities] = await Promise.all([
      Car.find({ isLocked: false }),
      Tour.find({ isLocked: false }),
      KhachSan.find({ isLocked: false }),
      MayBay.find({ flightStatus: 'Scheduled' }),
      Cabin.find({ status: 'Active' }),
      DiaDiemDuLich.find({ trangThai: 'Active' }),
      ItineraryTemplate.find({}),
      ThanhPho.find({})
    ]);

    console.log(' Dữ liệu đã sẵn sàng');
    console.log(' Cars:', cars.length);
    console.log(' Tours:', tours.length);
    console.log(' Hotels:', hotels.length);
    console.log(' Flights:', flights.length);
    console.log(' Cabins:', cabins.length);
    console.log(' Destinations:', destinations.length);
    console.log(' Cities:', cities.length);
    console.log(' Itinerary Templates:', itineraryTemplates.length);

    const cityMap = {};
    cities.forEach(city => {
      cityMap[city._id.toString()] = city.tenThanhPho;
    });


    const enrichedDestinations = destinations.map(d => ({
      ...d.toObject(),
      tenThanhPho: cityMap[d.thanhPhoId?.toString()] || null
    }));

    const mockData = {
      cars,
      tours,
      hotels,
      flights,
      cabins,
      destinations: enrichedDestinations, // dùng version có tên thành phố
      itineraryTemplates,
      cityMap // gửi kèm nếu API tiếp theo cần
    };

    console.log(' Gọi callTwoAPIsSequentially...');
    const result = await callTwoAPIsSequentially(userInput, mockData);

    console.log(' Tạo kế hoạch thành công:', result);

    return res.status(200).json(result);
  } catch (err) {
    console.error('Lỗi generateTripPlan:', err.stack || err.message);
    return res.status(500).json({ message: 'Lỗi khi tạo kế hoạch chuyến đi' });
  }
};
