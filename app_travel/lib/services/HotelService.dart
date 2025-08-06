import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/Service_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/config.dart';  // Đảm bảo import đúng model


Future<HotelModel> fetchHotelById(String hotelId) async {
  final url = Uri.parse('${Config.apiURL}/khachsan/$hotelId');
  final response = await http.get(url);

  if (response.statusCode == 200) {
    final data = json.decode(response.body);
    return HotelModel.fromJson(data);
  } else {
    throw Exception('Failed to load hotel');
  }
}

class HotelService {

  static Future<List<HotelModel>> fetchHotels() async {
final response = await http.get(Uri.parse("${Config.apiURL}/khachsanDes"));
    if (response.statusCode == 200) {
      List<dynamic> hotelsJson = json.decode(response.body);

      // Chuyển danh sách JSON thành danh sách các đối tượng HotelModel
      return hotelsJson.map((hotel) => HotelModel.fromJson(hotel)).toList();
    } else {
      throw Exception('Failed to load hotels');
    }
  }

   Future<List<HotelModel>> fetchRandomKhachSan() async {
    final response = await http.get(Uri.parse('${Config.apiURL}/khachsan/random'));

    if (response.statusCode == 200) {
      final List<dynamic> data = json.decode(response.body);
      return data.map((json) => HotelModel.fromJson(json)).toList();
    } else {
      throw Exception('Không thể tải danh sách khách sạn ngẫu nhiên: ${response.statusCode}');
    }
  }

  
}
Future<List<DateTime>> fetchBookedDates(String hotelId) async {
  final url = Uri.parse('${Config.apiURL}/bookings/hotel/$hotelId');
  print('fetchBookedDates url: $url');
  final response = await http.get(url);

  if (response.statusCode == 200) {
    final List<dynamic> data = json.decode(response.body);
    print('fetchBookedDates data: $data');
    List<DateTime> bookedDates = [];

    for (var item in data) {
      DateTime? startDate = item['ngayDat'] != null ? DateTime.parse(item['ngayDat']) : null;
      DateTime? endDate = item['ngayTra'] != null ? DateTime.parse(item['ngayTra']) : null;

      if (startDate != null && endDate != null) {
        // Add all dates in the range
        for (DateTime date = startDate; date.isBefore(endDate.add(Duration(days: 1))); date = date.add(Duration(days: 1))) {
          bookedDates.add(date);
        }
      }
    }

    return bookedDates;
  } else {
    print('Failed to load booked dates: ${response.statusCode}');
    return []; // ⬅ fallback an toàn
  }
}

//${Config.apiURL}/dichvu/khachsan
Future<List<HotelServiceModel>> fetchHotelServices(String hotelId) async {
  final response = await http.get(Uri.parse('${Config.apiURL}/dichvu/khachsan/$hotelId'));

  if (response.statusCode == 200) {
    final jsonData = jsonDecode(response.body);
    if (jsonData['success'] == true && jsonData['data'] is List) {
      return (jsonData['data'] as List)
          .map((e) => HotelServiceModel.fromJson(e))
          .toList();
    }
  }
  return [];
}

 Future<List<HotelServiceModel>> getDichVuByPhong(String idPhong) async {
    try {
      final response = await http.get(Uri.parse('${Config.apiURL}/dichvu/phong/$idPhong'));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final List<dynamic> listJson = data['data'];
        return listJson.map((e) => HotelServiceModel.fromJson(e)).toList();
      } else {
        throw Exception('Lỗi khi lấy dịch vụ');
      }
    } catch (e) {
      print('Lỗi khi gọi API dịch vụ: $e');
      return [];
    }
  }

 