import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/PaymentSuccess.dart';
import 'package:webview_flutter/webview_flutter.dart';

class VNPCheckoutPaymentScreen extends StatefulWidget {
  final String orderId;
  final String userEmail;
  final double totalPrice;
  final double originalPrice;
  final List<Map<String, dynamic>> selectedItems;

  const VNPCheckoutPaymentScreen({
    Key? key,
    required this.orderId,
    required this.userEmail,
    required this.totalPrice,
    required this.originalPrice,
    required this.selectedItems,
  }) : super(key: key);

  @override
  State<VNPCheckoutPaymentScreen> createState() => _VNPCheckoutPaymentScreenState();
}

class _VNPCheckoutPaymentScreenState extends State<VNPCheckoutPaymentScreen> {
  late WebViewController _controller;
  String? _paymentUrl;
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (String url) {
            if (url.contains("vnp_ResponseCode=00")) {
              _handlePaymentSuccess();
            } else if (url.contains("vnp_ResponseCode")) {
              _handlePaymentFailed();
            }
          },
        ),
      );

    _initiateVNPay();
  }

  Future<void> _initiateVNPay() async {
    try {
      final url = Uri.parse('${Config.apiURL}/vnpay/checkout');
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'orderId': widget.orderId,
          'userEmail': widget.userEmail,
          'totalPrice': widget.totalPrice,
        }),
      );

      final data = jsonDecode(response.body);
      if (data['code'] == '00' && data['paymentUrl'] != null) {
        setState(() {
          _paymentUrl = data['paymentUrl'];
          _loading = false;
        });

        _controller.loadRequest(Uri.parse(_paymentUrl!));
      } else {
        setState(() {
          _loading = false;
          _error = 'Không thể tạo thanh toán: ${data['message'] ?? 'Không rõ lỗi'}';
        });
      }
    } catch (e) {
      setState(() {
        _loading = false;
        _error = 'Lỗi khi khởi tạo thanh toán: $e';
      });
    }
  }

 void _handlePaymentSuccess() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(
        builder: (_) => const PaymentSuccessVNPayScreen(),
      ),
    );
  }

  void _handlePaymentFailed() {
    Navigator.pop(context);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Thanh toán thất bại hoặc bị huỷ.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('VNPay Checkout'),
        backgroundColor: Colors.deepPurple,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Text(
                    _error!,
                    style: const TextStyle(color: Colors.red),
                  ),
                )
              : Column(
                  children: [
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 10),
                      child: Text(
                        'Vui lòng không đóng ứng dụng khi đang xử lý thanh toán.',
                        style: TextStyle(color: Colors.grey),
                      ),
                    ),
                    Expanded(child: WebViewWidget(controller: _controller)),
                  ],
                ),
    );
  }
}
