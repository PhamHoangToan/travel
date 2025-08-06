import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/car_booking.dart';
import 'package:travel_app/config.dart';

class CarService {
  static const String baseUrl = Config.apiURL;

  // Lấy danh sách địa điểm đón
  static Future<List<String>> fetchPickupLocations() async {
    final response = await http.get(Uri.parse('$baseUrl/car/diadiem'));

    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return List<String>.from(data);
    } else {
      throw Exception('Không thể tải danh sách địa điểm đón');
    }
  }

  // Tìm xe còn trống
  static Future<List<dynamic>> searchCars({
    required String pickupLocation,
    required DateTime startDate,
    required DateTime endDate,
    required bool hasDriver,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/car/search'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode({
        'diaDiemDon': pickupLocation,
        'ngayBatDau': startDate.toIso8601String(),
        'ngayKetThuc': endDate.toIso8601String(),
        'coTaiXe': hasDriver,
      }),
    );

    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return data;
    } else {
      throw Exception('Không thể tìm xe: ${response.body}');
    }
  }

  // Lấy thời gian khả dụng của xe
  static Future<Map<String, DateTime>> fetchCarAvailability(String carId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) {
        throw Exception('Token không tồn tại. Vui lòng đăng nhập.');
      }

      final response = await http.get(
        Uri.parse('$baseUrl/cars/$carId/availability'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return {
          'startDate': DateTime.parse(data['startDate'] ?? DateTime.now().toIso8601String()),
          'endDate': DateTime.parse(data['endDate'] ?? DateTime.now().add(Duration(days: 1)).toIso8601String()),
        };
      }

      return {
        'startDate': DateTime.now(),
        'endDate': DateTime.now().add(Duration(days: 1)),
      };
    } catch (e) {
      print('Exception fetching car availability: $e');
      return {
        'startDate': DateTime.now(),
        'endDate': DateTime.now().add(Duration(days: 1)),
      };
    }
  }

  // Lấy danh sách đặt xe của người dùng
  static Future<List<CarBooking>> fetchUserCarBookings(String token) async {
    print("🚗 Using token: $token");

    final response = await http.get(
      Uri.parse('$baseUrl/my-car-bookings'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );

    if (response.statusCode == 200) {
      final decoded = json.decode(response.body);

      if (decoded is List) {
        return decoded.map((json) => CarBooking.fromJson(json)).toList();
      }

      if (decoded is Map && decoded['data'] is List) {
        final List<dynamic> data = decoded['data'];
        return data.map((json) => CarBooking.fromJson(json)).toList();
      }

      throw Exception('Unexpected response format: $decoded');
    } else {
      throw Exception('Failed to load car bookings: ${response.statusCode}');
    }
  }

 

  static Future<List<dynamic>> getRandomCars() async {
    final response = await http.get(Uri.parse('$baseUrl/car/random'));

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Không thể lấy danh sách xe ngẫu nhiên: ${response.statusCode}');
    }
  }

  static Future<bool> cancelCarBooking(String id, String token) async {
  final response = await http.delete(
    Uri.parse('${Config.apiURL}/car-bookings/$id'),
    headers: {
      'Authorization': 'Bearer $token',
    },
  );
  return response.statusCode == 200;
}

}
