// hotel_booking_service.dart
import 'package:http/http.dart' as http;
import 'dart:convert';

import '../../config.dart';

class HotelBookingService {
  static Future<String?> processHotelMoMoPayment({
  required String orderId,
  required String userEmail,
  required String hotelId,
  required String roomId,
  required String roomType,
  required DateTime startDate,
  required DateTime endDate,
  required int totalPrice,
}) async {
  final response = await http.post(
    Uri.parse('${Config.apiURL}/momo-hotel-payment'),
    headers: {'Content-Type': 'application/json'},
    body: jsonEncode({
      'orderId': orderId,
      'email': userEmail,
      'totalPrice': totalPrice,
    }),
  );

  if (response.statusCode == 200) {
    final json = jsonDecode(response.body);
    return json['payUrl']; // <- đảm bảo trả đúng tên
  } else {
    print("Lỗi khi gọi API MoMo: ${response.body}");
    return null;
  }
}

}
