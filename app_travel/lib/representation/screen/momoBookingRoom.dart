import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/services/HotelBookingService.dart';
import 'package:webview_flutter/webview_flutter.dart';

class MoMoHotelPaymentScreen extends StatefulWidget {
  final String bookingCode;
  final String userId;
  final String hotelId;
  final String roomId;
  final String roomType;
  final DateTime startDate;
  final DateTime endDate;
  final double totalPrice;

  const MoMoHotelPaymentScreen({
    Key? key,
    required this.bookingCode,
    required this.userId,
    required this.hotelId,
    required this.roomId,
    required this.roomType,
    required this.startDate,
    required this.endDate,
    required this.totalPrice,
  }) : super(key: key);

  @override
  State<MoMoHotelPaymentScreen> createState() => _MoMoHotelPaymentScreenState();
}

class _MoMoHotelPaymentScreenState extends State<MoMoHotelPaymentScreen> {
  late WebViewController _controller;
  String? _paymentUrl;
  String? _error;
  bool _loading = true;
  String? userEmail;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (String url) {
          if (url.contains("return")) {
            _handlePaymentSuccess();
          }
        },
      ));
    _loadEmailAndPay();
  }

  Future<void> _loadEmailAndPay() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    userEmail = prefs.getString('userEmail');
    print("📨 Email từ SharedPreferences: $userEmail");

    if (userEmail != null && userEmail!.isNotEmpty) {
      await _initiatePayment();
    } else {
      setState(() {
        _loading = false;
        _error = "Không tìm thấy email người dùng. Vui lòng đăng nhập lại.";
      });
    }
  }

  Future<void> _initiatePayment() async {
    try {
      print("📤 Gửi MoMo: { orderId: '${widget.bookingCode}', totalPrice: ${widget.totalPrice}, email: $userEmail }");

      final paymentUrl = await HotelBookingService.processHotelMoMoPayment(
        orderId: widget.bookingCode,
        userEmail: userEmail!,
        hotelId: widget.hotelId,
        roomId: widget.roomId,
        roomType: widget.roomType,
        startDate: widget.startDate,
        endDate: widget.endDate,
        totalPrice: widget.totalPrice.toInt(),
      );

      if (paymentUrl != null) {
        setState(() {
          _paymentUrl = paymentUrl;
          _loading = false;
        });

        _controller.loadRequest(Uri.parse(paymentUrl));
      } else {
        setState(() {
          _loading = false;
          _error = "Không thể khởi tạo thanh toán.";
        });
      }
    } catch (e) {
      setState(() {
        _loading = false;
        _error = "Lỗi xảy ra khi gọi API: $e";
      });
    }
  }

  void _handlePaymentSuccess() {
    Navigator.pushNamedAndRemoveUntil(context, '/home_screen', (route) => false);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text(" Thanh toán MoMo thành công!")),
    );
  }

  @override
  Widget build(BuildContext context) {
    final formattedPrice = NumberFormat.currency(locale: 'vi_VN', symbol: '₫').format(widget.totalPrice);

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.pink,
        title: const Text("Thanh toán MoMo", style: TextStyle(color: Colors.white)),
        centerTitle: true,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: Colors.red)))
              : Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        children: [
                          Text("Mã đặt phòng: #${widget.bookingCode}",
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 8),
                          Text("Tổng tiền: $formattedPrice",
                              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.red)),
                          const SizedBox(height: 12),
                        ],
                      ),
                    ),
                    const Divider(thickness: 1),
                    Expanded(child: WebViewWidget(controller: _controller)),
                  ],
                ),
    );
  }
}
