import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/car_booking.dart';
import 'package:travel_app/config.dart';

class CarBookingService {
  static const String baseUrl = Config.apiURL; // ví dụ: 192.168.1.10:3000

  static Future<Map<String, dynamic>> createCarBooking({
    required String carId,
    required String userId,
    required String pickupLocation,
    required String dropoffLocation,
    required DateTime pickupDate,
    required DateTime dropoffDate,
    required int numberOfGuests,
    required double totalPrice,
    required double originalPrice,
    required double discountPercentage,
    String? specialRequest,
    String? promoCode,
    String? paymentMethod,
  }) async {
    final url = Uri.parse('$baseUrl/carBooking/create');

    final body = {
      'carId': carId,
      'userId': userId,
      'pickupLocation': pickupLocation,
      'dropoffLocation': dropoffLocation,
      'pickupDate': pickupDate.toIso8601String(),
      'dropoffDate': dropoffDate.toIso8601String(),
      'numberOfGuests': numberOfGuests,
      'totalPrice': totalPrice,
      'originalPrice': originalPrice,
      'discountPercentage': discountPercentage,
      if (specialRequest != null) 'specialRequest': specialRequest,
      if (promoCode != null) 'promoCode': promoCode,
      if (paymentMethod != null) 'paymentMethod': paymentMethod,
    };

    try {
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: json.encode(body),
      );

      if (response.statusCode == 201) {
        return {
          'success': true,
          'data': json.decode(response.body),
        };
      } else {
        return {
          'success': false,
          'error': json.decode(response.body)['error'] ?? 'Unknown error',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'error': e.toString(),
      };
    }
  }


  static Future<String?> processCabinMoMoPayment({
    required String orderId,
    required String userEmail,
    required int totalPrice,
  }) async {
    try {
      final url = Uri.parse('${Config.apiURL}/momo-car-payment');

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

  Future<List<CarBooking>> fetchUserCarBookings(String token) async {
  print("🚗 Using token: $token");

  final response = await http.get(
    Uri.parse('${Config.apiURL}/my-car-bookings'),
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
}
  