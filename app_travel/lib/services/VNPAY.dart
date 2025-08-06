import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/config.dart';

Future<String?> createVNPayPayment({
  required String orderId,
  required String userEmail,
  required String hotelId,
  required String roomId,
  required String roomType,
  required DateTime startDate,
  required DateTime endDate,
  required int totalPrice,
}) async {
  final apiUrl = Uri.parse('${Config.apiURL}/create-payment');

  try {
    final response = await http.post(
      apiUrl,
      headers: {'Content-Type': 'application/json'},
      body: json.encode({
        'orderId': orderId,
        'userEmail': userEmail,
        'hotelId': hotelId,
        'roomId': roomId,
        'roomType': roomType,
        'startDate': startDate.toIso8601String(),
        'endDate': endDate.toIso8601String(),
        'totalPrice': totalPrice,
      }),
    );
print(' tessssssss: ${response.statusCode}');
    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      final paymentUrl = data['paymentUrl'];
      return paymentUrl;
    } else {
      print('❌ Lỗi tạo thanh toán: ${response.statusCode}');
      return null;
    }
  } catch (e) {
    print('❌ Lỗi khi tạo thanh toán VNPay: $e');
    return null;
  }
}
