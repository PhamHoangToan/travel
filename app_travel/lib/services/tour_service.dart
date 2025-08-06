import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/booking_tour.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/config.dart';

class TourService {
  static Future<List<String>> fetchCitiesWithTours() async {
    final response = await http.get(Uri.parse('${Config.apiURL}/destinations/with-tour'));
    if (response.statusCode == 200) {
      List<dynamic> data = jsonDecode(response.body);
      return data.map((e) => e.toString()).toList();
    } else {
      throw Exception('Lỗi khi lấy danh sách thành phố');
    }
  }


  static Future<List<Map<String, dynamic>>> fetchToursByCity(String cityName) async {
    final response = await http.get(
      Uri.parse('${Config.apiURL}/tour/by-city/$cityName'),
      headers: {"Content-Type": "application/json"},
    );

    if (response.statusCode == 200) {
      final List data = json.decode(response.body);
      return data.cast<Map<String, dynamic>>();
    } else {
      throw Exception('Failed to load tours');
    }
  }

  Future<List<Map<String, dynamic>>> fetchTourOptions(String tourId) async {
  final url = Uri.parse('${Config.apiURL}/tour-options/$tourId');
  final response = await http.get(url);

  if (response.statusCode == 200) {
    return List<Map<String, dynamic>>.from(json.decode(response.body));
  } else {
    throw Exception('Failed to load tour options');
  }
}

 // Thêm tour vào giỏ hàng
 static Future<bool> addToCart({
  required String userId,
  required String tourId,
  required String optionId,
  required int quantity,
  required String token,
  required int adultCount,
  required int childCount,
  required int price,
}) async {
  final url = Uri.parse('${Config.apiURL}/khachhang/$userId/cart-tour/$tourId/$optionId');

  final response = await http.post(
    url,
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
    body: jsonEncode({
      'quantity': quantity,
      'adultCount': adultCount,
      'childCount': childCount,
      'price': price,
    }),
  );

  return response.statusCode == 200;
}

  // Xoá tour khỏi giỏ hàng
  static Future<Map<String, dynamic>> removeTourFromCart({
    required String userId,
    required String tourId,
    required String optionId,
  }) async {
    final url = Uri.parse('${Config.apiURL}/khachhang/$userId/cart-tour/$tourId/$optionId');

    final response = await http.delete(url);

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Lỗi khi xoá tour khỏi giỏ hàng: ${response.body}');
    }
  }

static Future<String?> processTourMoMoPayment({
  required String tourId,
  required String optionId,
  required String userId,
  required String userEmail,
  required int adultCount,
  required int childCount,
  required String paymentMethod,
  required int totalAmount,
}) async {
  try {
    final url = Uri.parse('${Config.apiURL}/paymentTour/momo-tour');

    final response = await http.post(
      url,
      headers: {
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'tourId': tourId,
        'optionId': optionId,
        'userId': userId,
        'email': userEmail,
        'adultCount': adultCount,
        'childCount': childCount,
        'paymentMethod': paymentMethod,
        'totalAmount': totalAmount,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final payUrl = data['payUrl'];
      if (payUrl != null && payUrl.toString().isNotEmpty) {
        return payUrl;
      } else {
        print("⚠️ Không có URL thanh toán trong phản hồi MoMo.");
        return null;
      }
    } else {
      print('❌ MoMo API error: ${response.statusCode} - ${response.body}');
      return null;
    }
  } catch (e) {
    print('❌ MoMo connection error: $e');
    return null;
  }
}

Future<List<TourBooking>> fetchUserTourBookings(String token) async {
  print("🔐 Using token: $token");

  final response = await http.get(
    Uri.parse('${Config.apiURL}/my-tour-bookings'),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    },
  );

  if (response.statusCode == 200) {
    final decoded = json.decode(response.body);

    if (decoded is List) {
      return decoded.map((json) => TourBooking.fromJson(json)).toList();
    }

    if (decoded is Map && decoded['data'] is List) {
      final List<dynamic> data = decoded['data'];
      return data.map((json) => TourBooking.fromJson(json)).toList();
    }

    throw Exception('Unexpected response format: $decoded');
  } else {
    throw Exception('Failed to load tour bookings: ${response.statusCode}');
  }
}

static Future<List<TourModel>> fetchRandomTours() async {
    final response = await http.get(Uri.parse('${Config.apiURL}/tours/random'));

    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return List<TourModel>.from(data.map((json) => TourModel.fromJson(json)));
    } else {
      throw Exception('Không thể lấy danh sách tour ngẫu nhiên: ${response.statusCode}');
    }
  }


  Future<bool> cancelTourBooking(String id, String token) async {
  final response = await http.delete(
    Uri.parse('${Config.apiURL}/tour-bookings/$id'),
    headers: {
      'Authorization': 'Bearer $token',
    },
  );
  return response.statusCode == 200;
}


}

