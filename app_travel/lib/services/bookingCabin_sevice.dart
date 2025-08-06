import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/booking_cabin.dart';
import 'dart:convert';
import 'package:travel_app/config.dart';

class BookingCabinService {
  static Future<Map<String, dynamic>> bookCabin({
    required String cabinId,
    required String scheduleId,
    required String userId,
    required int numberOfGuests,
    required double price,
    required double originalPrice,
    required double discountPercentage,
    String? specialRequest,
    required String paymentMethod,
    String? promoCode,
  }) async {
    try {
      final url = Uri.parse('${Config.apiURL}/datveCabin');

      final requestBody = {
        'cabinId': cabinId,
        'scheduleId': scheduleId,
        'userId': userId,
        'numberOfGuests': numberOfGuests,
        'totalPrice': price,
        'originalPrice': originalPrice,
        'discountPercentage': discountPercentage,
        'specialRequest': specialRequest,
        'paymentMethod': paymentMethod,
        if (promoCode != null) 'promoCode': promoCode,
      };

      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(requestBody),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else {
        final error = jsonDecode(response.body);
        throw Exception('Booking failed: ${response.statusCode} - ${error['error'] ?? 'Unknown error'}');
      }
    } catch (e) {
      throw Exception('Error booking cabin: $e');
    }
  }

  static Future<String?> processCabinMoMoPayment({
    required String orderId,
    required String userEmail,
    required int totalPrice,
  }) async {
    try {
      final url = Uri.parse('${Config.apiURL}/momo-cabin-payment');

      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'orderId': orderId,
          'email': userEmail,
          'totalPrice': totalPrice,
        }),
      );
      print('Sending email: $userEmail');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['payUrl'];
      } else {
        print('MoMo API error: ${response.statusCode} - ${response.body}');
        return null;
      }
    } catch (e) {
      print('MoMo connection error: $e');
      return null;
    }
  }

  Future<List<BookingCabin>> fetchUserCabinBookings(String token) async {
  print("Using token: $token");

  final response = await http.get(
    Uri.parse('${Config.apiURL}/my-cabin-bookings'),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    },
  );

  if (response.statusCode == 200) {
    final decoded = json.decode(response.body);

    // Nếu backend trả về mảng JSON trực tiếp
    if (decoded is List) {
      return decoded.map((json) => BookingCabin.fromJson(json)).toList();
    }

    // Nếu backend trả về theo dạng { data: [...] }
    if (decoded is Map && decoded['data'] is List) {
      final List<dynamic> data = decoded['data'];
      return data.map((json) => BookingCabin.fromJson(json)).toList();
    }

    throw Exception('Unexpected response format: $decoded');
  } else {
    throw Exception('Failed to load cabin bookings: ${response.statusCode}');
  }
}

Future<bool> cancelCabinBooking(String id, String token) async {
    final url = Uri.parse('${Config.apiURL}/datcabin/cancel/$id');
    final response = await http.delete(
      url,
      headers: {'Authorization': 'Bearer $token'},
    );

    return response.statusCode == 200;
  }

}