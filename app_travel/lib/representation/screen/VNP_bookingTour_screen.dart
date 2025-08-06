import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/PaymentSuccess.dart';
import 'package:webview_flutter/webview_flutter.dart';

class VNPBookingTourScreen extends StatefulWidget {
  final String bookingId;
  final double totalPrice;

  const VNPBookingTourScreen({
    Key? key,
    required this.bookingId,
    required this.totalPrice,
  }) : super(key: key);

  @override
  State<VNPBookingTourScreen> createState() => _VNPBookingTourScreenState();
}

class _VNPBookingTourScreenState extends State<VNPBookingTourScreen> {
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
        onNavigationRequest: (NavigationRequest request) {
          final url = request.url;
          if (url.contains("vnp_ResponseCode=00")) {
            _handlePaymentSuccess();
            return NavigationDecision.prevent;
          } else if (url.contains("vnp_ResponseCode")) {
            _handlePaymentFailed();
            return NavigationDecision.prevent;
          }
          return NavigationDecision.navigate;
        },
      ),
    );
  _initiatePayment();
}


  Future<void> _initiatePayment() async {
    try {
      final url = '${Config.apiURL}/tourBooking/vnpay';
      final body = {'bookingId': widget.bookingId};

      final response = await http.post(
        Uri.parse(url),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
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
          _error = "Tạo thanh toán VNPay thất bại: ${data['message'] ?? 'Không rõ lỗi'}";
        });
      }
    } catch (e) {
      setState(() {
        _loading = false;
        _error = "Không thể tạo thanh toán: $e";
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
      const SnackBar(content: Text("Thanh toán thất bại hoặc bị huỷ.")),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Thanh toán VNPay'),
        backgroundColor: Colors.deepPurple,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: Colors.red)))
              : Column(
                  children: [
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 12),
                      child: Text(
                        'Vui lòng không tắt màn hình khi đang xử lý thanh toán.',
                        style: TextStyle(fontStyle: FontStyle.italic, color: Colors.grey),
                      ),
                    ),
                    Expanded(child: WebViewWidget(controller: _controller)),
                  ],
                ),
    );
  }
}
