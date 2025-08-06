import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:travel_app/config.dart';
import 'package:webview_flutter/webview_flutter.dart';

class VNPBookingCabinScreen extends StatefulWidget {
  final String bookingCode;
  final String email;
  final String? yachtId;
  final String? cabinId;
  final String? name;
  final double totalPrice;

  const VNPBookingCabinScreen({
    Key? key,
    required this.bookingCode,
    required this.email,
    this.yachtId,
    this.cabinId,
    this.name,
    required this.totalPrice,
  }) : super(key: key);

  @override
  State<VNPBookingCabinScreen> createState() => _VNPBookingCabinScreenState();
}

class _VNPBookingCabinScreenState extends State<VNPBookingCabinScreen> {
  final String baseUrl = Config.apiURL;
  String? paymentUrl;
  bool isLoading = true;
  late final WebViewController _webViewController;

  @override
  void initState() {
    super.initState();
    _initiatePayment();
  }

  Future<void> _initiatePayment() async {
    try {
      final url = '$baseUrl/vnpay/cabin/create-payment';
      final body = {'bookingId': widget.bookingCode};
      final response = await http.post(
        Uri.parse(url),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      );

      final data = jsonDecode(response.body);
      if (data['code'] == '00' && data['paymentUrl'] != null) {
        setState(() {
          paymentUrl = data['paymentUrl'];
          isLoading = false;
        });
      } else {
        _showErrorAndExit('Tạo thanh toán VNPay thất bại: ${data['message'] ?? 'Không rõ lỗi'}');
      }
    } catch (e) {
      _showErrorAndExit('Không thể tạo thanh toán: $e');
    }
  }

  void _showErrorAndExit(String message) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    Navigator.pop(context, false);
  }

  Future<void> _checkPaymentStatus() async {
    try {
      final url = '$baseUrl/vnpay/cabin/check-payment-status?bookingId=${widget.bookingCode}';
      final response = await http.get(Uri.parse(url));
      final data = jsonDecode(response.body);

      if (data['status'] == 'PAID') {
        Navigator.pop(context, true);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Thanh toán chưa hoàn tất. Vui lòng thử lại.')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi kiểm tra trạng thái thanh toán: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Thanh toán VNPay')),
      body: isLoading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Expanded(
                  child: WebViewWidget(
                    controller: WebViewController()
                      ..setJavaScriptMode(JavaScriptMode.unrestricted)
                      ..loadRequest(Uri.parse(paymentUrl!)),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8.0),
                  child: Column(
                    children: [
                      ElevatedButton(
                        onPressed: _checkPaymentStatus,
                        child: const Text('Tôi đã thanh toán'),
                      ),
                      TextButton(
                        onPressed: () => Navigator.pop(context, false),
                        child: const Text('Huỷ'),
                      ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }
}
