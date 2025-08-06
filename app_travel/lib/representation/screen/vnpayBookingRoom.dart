import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/representation/screen/PaymentSuccess.dart';
import 'package:travel_app/services/HotelBookingService.dart';
import 'package:travel_app/services/VNPAY.dart';
import 'package:webview_flutter/webview_flutter.dart';

class VNPayHotelPaymentScreen extends StatefulWidget {
  final String bookingCode;
  final String userId;
  final String hotelId;
  final String roomId;
  final String roomType;
  final DateTime startDate;
  final DateTime endDate;
  final double totalPrice;

  const VNPayHotelPaymentScreen({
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
  State<VNPayHotelPaymentScreen> createState() => _VNPayHotelPaymentScreenState();
}

class _VNPayHotelPaymentScreenState extends State<VNPayHotelPaymentScreen> {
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
          if (url.contains("vnp_ResponseCode=00")) {
            _handlePaymentSuccess();
          } else if (url.contains("vnp_ResponseCode")) {
            _handlePaymentFailed();
          }
        },
      ));
    _loadEmailAndPay();
  }

  Future<void> _loadEmailAndPay() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    userEmail = prefs.getString('userEmail');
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
      final paymentUrl = await createVNPayPayment(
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
  Navigator.push(
    context,
    MaterialPageRoute(
      builder: (context) => const PaymentSuccessVNPayScreen(),
    ),
  );
}

  void _handlePaymentFailed() {
    Navigator.pop(context);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Thanh toán thất bại hoặc bị huỷ.")),
    );
  }

  @override
  Widget build(BuildContext context) {
    final formattedPrice = NumberFormat.currency(locale: 'vi_VN', symbol: '₫').format(widget.totalPrice);

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.deepPurple,
        title: const Text("Thanh toán VNPay", style: TextStyle(color: Colors.white)),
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
