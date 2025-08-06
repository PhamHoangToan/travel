import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/Data/model/favorite_response.dart';
import 'package:travel_app/config.dart';

class FavoriteRoomService {
  /// 🔁 Lấy cả phòng và cabin yêu thích
  static Future<FavoriteResponse> getAllFavorites(String userId) async {
  final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorites');
  try {
    final response = await http.get(url);
    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return FavoriteResponse.fromJson(data);
    } else {
      throw Exception("❌ Không thể lấy dữ liệu yêu thích: ${response.statusCode}");
    }
  } catch (e) {
    throw Exception("❌ Lỗi kết nối: $e");
  }
}

  /// 🧡 Thêm phòng vào yêu thích
  static Future<bool> addRoomToFavorite({
  required String userId,
  required String roomId,
  required DateTime startDate,
  required DateTime endDate,
  required List<String> services,
  required String note,
}) async {
  final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite');

  try {
    final body = {
      'phongId': roomId,
      'startDate': startDate.toIso8601String(),
      'endDate': endDate.toIso8601String(),
      'services': services,
      'note': note,
    };

    final response = await http.post(
      url,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );

    return response.statusCode == 200;
  } catch (e) {
    print("❌ Lỗi khi thêm vào yêu thích: $e");
    return false;
  }
}

  /// 🧹 Xoá phòng khỏi yêu thích
  static Future<bool> removeRoomFromFavorite(String userId, String phongId) async {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite/$phongId');
    try {
      final response = await http.delete(url);
      return response.statusCode == 200;
    } catch (e) {
      print("❌ Lỗi khi xoá phòng: $e");
      return false;
    }
  }
static Future<bool> addCabinToFavorite(String userId, String cabinId) async {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite-cabin/$cabinId');

    try {
      final response = await http.post(url);
      if (response.statusCode == 200) {
        print("✅ Thêm cabin vào yêu thích thành công.");
        return true;
      } else {
        print("❌ Thêm cabin thất bại: ${response.body}");
        return false;
      }
    } catch (e) {
      print("❌ Lỗi kết nối khi thêm cabin: $e");
      return false;
    }
  }

  /// Xoá cabin khỏi danh sách yêu thích
  static Future<bool> removeCabinFromFavorite(String userId, String cabinId) async {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite-cabin/$cabinId');

    try {
      final response = await http.delete(url);
      if (response.statusCode == 200) {
        print("✅ Xoá cabin khỏi yêu thích thành công.");
        return true;
      } else {
        print("❌ Xoá cabin thất bại: ${response.body}");
        return false;
      }
    } catch (e) {
      print("❌ Lỗi kết nối khi xoá cabin: $e");
      return false;
    }
  }


  static Future<bool> addCarToFavorite(String userId, String carId) async {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite-car/$carId');
    try {
      final response = await http.post(url);
      return response.statusCode == 200;
    } catch (e) {
      print("❌ Lỗi khi thêm xe yêu thích: $e");
      return false;
    }
  }

  static Future<bool> removeCarFromFavorite(String userId, String carId) async {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite-car/$carId');
    try {
      final response = await http.delete(url);
      return response.statusCode == 200;
    } catch (e) {
      print("❌ Lỗi khi xoá xe yêu thích: $e");
      return false;
    }
  }
 static Future<bool> removeFlightFromFavorite(String userId, String flightId) async {
    final url = Uri.parse("${Config.apiURL}/khachhang/$userId/favorite-flight/$flightId");
    try {
      final response = await http.delete(url);

      if (response.statusCode == 200) {
        print("✅ Đã xóa chuyến bay khỏi yêu thích");
        return true;
      } else {
        print("❌ Xóa chuyến bay thất bại: ${response.body}");
        return false;
      }
    } catch (e) {
      print("❌ Lỗi khi xóa chuyến bay yêu thích: $e");
      return false;
    }
  }

  static Future<String> fetchScheduleId(String cabinId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) {
        throw Exception('Token không tồn tại. Vui lòng đăng nhập.');
      }

      final response = await http.get(
        Uri.parse('${Config.apiURL}/cabins/$cabinId/schedule'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        // Giả định API trả về { "scheduleId": "some_id" } hoặc danh sách lịch trình
        if (data is Map<String, dynamic> && data.containsKey('scheduleId')) {
          return data['scheduleId'] as String;
        } else if (data is List && data.isNotEmpty) {
          // Nếu API trả về danh sách, lấy scheduleId đầu tiên
          return data[0]['scheduleId'] as String? ?? '';
        }
        return '';
      } else {
        print('Error fetching scheduleId: ${response.statusCode} - ${response.body}');
        return '';
      }
    } catch (e) {
      print('Exception fetching scheduleId: $e');
      return '';
    }
  }
static Future<Map<String, dynamic>> previewCheckout(List<Map<String, dynamic>> selectedItems) async {
  final prefs = await SharedPreferences.getInstance();
  final token = prefs.getString('token');

  // Trích id từ từng phần tử
  final selectedIds = selectedItems.map((item) => item['id'].toString()).toList();

  final response = await http.post(
    Uri.parse('${Config.apiURL}/checkout/preview'),
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
    body: jsonEncode({'selectedIds': selectedIds}),
  );

  if (response.statusCode == 200) {
    return jsonDecode(response.body);
  }
  throw Exception('Failed to preview checkout');
}


static Future<bool> removeTourFromFavorite(String userId, String tourId, String optionId) async {
  final url = Uri.parse('${Config.apiURL}/khachhang/$userId/cart-tour/$tourId/$optionId');
  final response = await http.delete(url);

  if (response.statusCode == 200) {
    return true;
  } else {
    print('❌ Xóa tour lỗi: ${response.body}');
    return false;
  }
}
static Future<bool> removeSeat(String userId, String flightId, String seatNumber) async {
  try {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/favorite-flight/$flightId/remove-seat');

    final response = await http.patch(
      url,
      headers: {'Content-Type': 'application/json'},
      body: json.encode({"seatNumbers": [seatNumber]}),
    );

    return response.statusCode == 200;
  } catch (e) {
    print("❌ Error: $e");
    return false;
  }
}

}

