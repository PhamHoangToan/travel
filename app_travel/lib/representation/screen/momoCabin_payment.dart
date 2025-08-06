import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/services/bookingCabin_sevice.dart';
import 'package:webview_flutter/webview_flutter.dart';

class MoMoCabinPaymentScreen extends StatefulWidget {
  final String bookingCode;
  final String email;
  final String yachtId;
  final String id;
  final String name;
  final double totalPrice;

  const MoMoCabinPaymentScreen({
    Key? key,
    required this.bookingCode,
    required this.email,
    required this.yachtId,
    required this.id,
    required this.name,
    required this.totalPrice,
  }) : super(key: key);

  @override
  State<MoMoCabinPaymentScreen> createState() => _MoMoCabinPaymentScreenState();
}

class _MoMoCabinPaymentScreenState extends State<MoMoCabinPaymentScreen> {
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
    try {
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
    } catch (e) {
      print("❌ Lỗi khi tải email từ SharedPreferences: $e");
      setState(() {
        _loading = false;
        _error = "Đã xảy ra lỗi khi tải email.";
      });
    }
  }

  Future<void> _initiatePayment() async {
    try {
      print("📤 Gửi yêu cầu MoMo Cabin: { orderId: '${widget.bookingCode}', totalPrice: ${widget.totalPrice.toInt()}, email: $userEmail }");

      final payUrl = await BookingCabinService.processCabinMoMoPayment(
        orderId: widget.bookingCode,
        userEmail: userEmail!,
        totalPrice: widget.totalPrice.toInt(),
      );

      if (payUrl != null && payUrl.isNotEmpty) {
        print("✅ Nhận được URL thanh toán: $payUrl");
        setState(() {
          _paymentUrl = payUrl;
          _loading = false;
        });
        _controller.loadRequest(Uri.parse(payUrl));
      } else {
        print("⚠️ Không nhận được URL thanh toán từ hệ thống.");
        setState(() {
          _loading = false;
          _error = "Không thể khởi tạo thanh toán.";
        });
      }
    } catch (e) {
      print("❌ Lỗi khi gọi API thanh toán: $e");
      setState(() {
        _loading = false;
        _error = "Lỗi xảy ra khi gọi API: $e";
      });
    }
  }

  void _handlePaymentSuccess() {
    print("🎉 Thanh toán thành công qua MoMo!");
    Navigator.pushNamedAndRemoveUntil(context, '/home_screen', (route) => false);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Thanh toán MoMo thành công!")),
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
                          Text("Mã đặt cabin: #${widget.bookingCode}",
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
