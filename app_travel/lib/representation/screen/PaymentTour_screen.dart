import 'dart:convert';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/passenger_model.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/MoMoTourPayment_screen.dart';
import 'package:travel_app/representation/screen/VNP_bookingTour_screen.dart';

class PaymentTourScreen extends StatefulWidget {
  static const String routeName = '/payment';

 final TourModel tour;

  final Map<String, dynamic> option;
  final int adultCount;
  final int childCount;

  const PaymentTourScreen({
    super.key,
    required this.tour,
    required this.option,
    required this.adultCount,
    required this.childCount,
  });

  @override
  State<PaymentTourScreen> createState() => _PaymentTourScreenState();
}

class _PaymentTourScreenState extends State<PaymentTourScreen> {
  late Future<KhachHangModel> _futureUser;
  String? selectedPayment = 'MoMo';

  @override
  void initState() {
    super.initState();
    _futureUser = fetchCurrentUser();
  }

  Future<void> _createPayment(KhachHangModel user) async {
    final token = await _getToken();
    if (token == null) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Vui lòng đăng nhập lại')));
      return;
    }

    final totalPrice = (widget.adultCount * widget.option['price']) +
        (widget.childCount * (widget.option['price'] ~/ 2));

    final body = {
      'tourId': widget.tour.id,
      'optionId': widget.option['_id'],
      'userId': user.id,
      'adultCount': widget.adultCount,
      'childCount': widget.childCount,
      'paymentMethod': selectedPayment,
      'totalAmount': totalPrice,
    };

    try {
      final response = await http.post(
        Uri.parse('${Config.apiURL}/tourBooking/create'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: jsonEncode(body),
      );

      if (response.statusCode == 201 || response.statusCode == 200) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đặt tour thành công!')),
        );
        Navigator.popUntil(context, ModalRoute.withName('/home'));
      } else {
        final err = json.decode(response.body);
        throw Exception(err['message'] ?? 'Lỗi khi đặt tour');
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: $e')),
      );
    }
  }

  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  Future<KhachHangModel> fetchCurrentUser() async {
    final token = await _getToken();
    if (token == null) {
      Navigator.pushNamed(context, '/login_screen');
      throw Exception("Chưa đăng nhập");
    }

    final response = await http.get(
      Uri.parse('${Config.apiURL}/user/profile'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    ).timeout(const Duration(seconds: 30), onTimeout: () {
      throw TimeoutException("Hết thời gian tải thông tin khách hàng");
    });

    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return KhachHangModel.fromJson(data);
    } else {
      throw Exception('Không thể tải thông tin khách hàng');
    }
  }

  @override
  Widget build(BuildContext context) {
    final formatter = NumberFormat.currency(locale: 'vi_VN', symbol: '₫');
    final totalPrice = (widget.adultCount * widget.option['price']) +
        (widget.childCount * (widget.option['price'] ~/ 2));
    final String imageUrl = (widget.tour.image ?? '').startsWith('http')
    ? (widget.tour.image ?? '')
    : '${Config.apiURLIMG}${widget.tour.image ?? ''}';
    final String validDate = widget.option['date'] ?? '26 thg 6 2025';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Xác nhận thanh toán'),
        backgroundColor: Colors.lightBlue,
        foregroundColor: Colors.white,
      ),
      body: FutureBuilder<KhachHangModel>(
        future: _futureUser,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(child: Text('Lỗi: ${snapshot.error}'));
          }

          final user = snapshot.data!;

          return Padding(
            padding: const EdgeInsets.all(16),
            child: ListView(
              children: [
                Card(
                  elevation: 2,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: const [
                            Icon(Icons.error_outline, color: Colors.red),
                            SizedBox(width: 8),
                            Text('Double-check your booking before paying',
                                style: TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 14,
                                    color: Colors.grey)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: Image.network(imageUrl,
                                  width: 80, height: 80, fit: BoxFit.cover),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('Vé ${widget.tour.tourName}',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 16),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis),
                                  Text(widget.option['title'] ?? 'NGƯỜI LỚN',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w500)),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Column(
                            children: [
                              Row(
                                children: [
                                  const SizedBox(width: 8),
                                  const Icon(Icons.calendar_today,
                                      size: 18, color: Colors.orange),
                                  const SizedBox(width: 8),
                                  const Text('Có hiệu lực vào ',
                                      style: TextStyle(color: Colors.black87)),
                                  Text(validDate,
                                      style: const TextStyle(
                                          color: Colors.orange,
                                          fontWeight: FontWeight.bold)),
                                ],
                              ),
                              const SizedBox(height: 8),
                              const Row(
                                children: [
                                  SizedBox(width: 8),
                                  Icon(Icons.event_busy,
                                      size: 18, color: Colors.grey),
                                  SizedBox(width: 8),
                                  Text('Không thể đổi lịch',
                                      style: TextStyle(color: Colors.grey)),
                                ],
                              ),
                              const SizedBox(height: 8),
                              const Row(
                                children: [
                                  SizedBox(width: 8),
                                  Icon(Icons.block,
                                      size: 18, color: Colors.grey),
                                  SizedBox(width: 8),
                                  Text('Không thể hoàn tiền',
                                      style: TextStyle(color: Colors.grey)),
                                ],
                              ),
                            ],
                          ),
                        )
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                Card(
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                  elevation: 2,
                  margin: const EdgeInsets.only(bottom: 16),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.person, color: Colors.blueAccent),
                            SizedBox(width: 8),
                            Text('Thông tin khách hàng',
                                style: TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 16)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text('👤 Họ tên: ${user.name}',
                            style: const TextStyle(fontSize: 15)),
                        Text('📧 Email: ${user.email}',
                            style: const TextStyle(fontSize: 15)),
                        Text('📞 SĐT: ${user.sdt}',
                            style: const TextStyle(fontSize: 15)),
                      ],
                    ),
                  ),
                ),
                Card(
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                  elevation: 2,
                  margin: const EdgeInsets.only(bottom: 16),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.receipt_long, color: Colors.teal),
                            SizedBox(width: 8),
                            Text('Chi tiết đặt vé',
                                style: TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 16)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                            '👨‍👩‍👧 Người lớn: ${widget.adultCount} x ${formatter.format(widget.option['price'])}',
                            style: const TextStyle(fontSize: 15)),
                        Text(
                            '🧒 Trẻ em: ${widget.childCount} x ${formatter.format(widget.option['price'] ~/ 2)}',
                            style: const TextStyle(fontSize: 15)),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            const Icon(Icons.payment, color: Colors.deepOrange),
                            const SizedBox(width: 8),
                            Text(
                                'Tổng thanh toán: ${formatter.format(totalPrice)}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 16,
                                    color: Colors.deepOrange)),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                Card(
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                  elevation: 2,
                  margin: const EdgeInsets.only(bottom: 24),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.payment_outlined, color: Colors.indigo),
                            SizedBox(width: 8),
                            Text('Phương thức thanh toán',
                                style: TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 16)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        RadioListTile<String>(
                          value: 'MoMo',
                          groupValue: selectedPayment,
                          onChanged: (value) =>
                              setState(() => selectedPayment = value),
                          title: const Text('MoMo'),
                          secondary:
                              Image.asset('assets/icons/minus.png', width: 30),
                        ),
                        RadioListTile<String>(
                          value: 'ZaloPay',
                          groupValue: selectedPayment,
                          onChanged: (value) =>
                              setState(() => selectedPayment = value),
                          title: const Text('ZaloPay'),
                          secondary:
                              Image.asset('assets/icons/bed.png', width: 30),
                        ),
                        RadioListTile<String>(
                          value: 'VNPay',
                          groupValue: selectedPayment,
                          onChanged: (value) =>
                              setState(() => selectedPayment = value),
                          title: const Text('VNPay'),
                          secondary:
                              Image.asset('assets/icons/seat.png', width: 30),
                        ),
                        RadioListTile<String>(
                          value: 'Tiền mặt',
                          groupValue: selectedPayment,
                          onChanged: (value) =>
                              setState(() => selectedPayment = value),
                          title: const Text('Thanh toán khi đến nơi'),
                          secondary:
                              const Icon(Icons.money, color: Colors.green),
                        ),
                      ],
                    ),
                  ),
                ),
              ElevatedButton(
  onPressed: () async {
    final user = await _futureUser;
    final totalPrice = (widget.adultCount * widget.option['price']) +
        (widget.childCount * (widget.option['price'] ~/ 2));
    final double total = totalPrice.toDouble();

    // Nếu chọn MoMo
    if (selectedPayment == 'MoMo') {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => MoMoTourPaymentScreen(
            bookingCode: 'TOUR-${DateTime.now().millisecondsSinceEpoch}',
            email: user.email ?? '',
            tourName: widget.tour.tourName,
            totalPrice: total,
            tourId: widget.tour.id,
            optionId: widget.option['_id'],
            userId: user.id,
            adultCount: widget.adultCount,
            childCount: widget.childCount,
          ),
        ),
      );
    }

    // Nếu chọn VNPay
    else if (selectedPayment == 'VNPay') {
      final bookingId = await _createTourBooking(user, total, 'VNPay');
      if (bookingId != null) {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => VNPBookingTourScreen(
              bookingId: bookingId,
              totalPrice: total,
            ),
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể tạo booking tour')),
        );
      }
    }

    // Nếu chọn phương thức khác (ZaloPay, Tiền mặt)
    else {
      await _createPayment(user);
    }
  },
  style: ElevatedButton.styleFrom(
    backgroundColor: Colors.lightBlue,
    padding: const EdgeInsets.symmetric(vertical: 14),
  ),
  child: const Text('Thanh toán', style: TextStyle(fontSize: 16)),
)

              ],
            ),
          );
        },
      ),
    );
  }
  
 Future<String?> _createTourBooking(KhachHangModel user, double totalAmount, String paymentMethod) async {
  final token = await _getToken();
  if (token == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Vui lòng đăng nhập lại')),
    );
    return null;
  }

  final body = {
    'tourId': widget.tour.id,
    'optionId': widget.option['_id'],
    'userId': user.id,
    'adultCount': widget.adultCount,
    'childCount': widget.childCount,
    'paymentMethod': paymentMethod,
    'totalAmount': totalAmount,
  };

  try {
    final response = await http.post(
      Uri.parse('${Config.apiURL}/tourBooking/create'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
      body: jsonEncode(body),
    );

    if (response.statusCode == 200 || response.statusCode == 201) {
      final data = jsonDecode(response.body);
      return data['_id']; // bookingId để dùng cho VNPay
    } else {
      final err = jsonDecode(response.body);
      throw Exception(err['message'] ?? 'Lỗi khi tạo booking');
    }
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Lỗi tạo booking: $e')),
    );
    return null;
  }
}

}
