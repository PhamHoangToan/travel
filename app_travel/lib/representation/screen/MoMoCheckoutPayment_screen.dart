import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:travel_app/config.dart';

class MoMoCheckoutPaymentScreen extends StatefulWidget {
  final String orderId;
  final String userEmail;
  final double totalPrice;
  final double originalPrice;
  final List<Map<String, dynamic>> selectedItems;

  const MoMoCheckoutPaymentScreen({
    Key? key,
    required this.orderId,
    required this.userEmail,
    required this.totalPrice,
    required this.originalPrice,
    required this.selectedItems,
  }) : super(key: key);

  @override
  State<MoMoCheckoutPaymentScreen> createState() =>
      _MoMoCheckoutPaymentScreenState();
}

class _MoMoCheckoutPaymentScreenState extends State<MoMoCheckoutPaymentScreen> {
  late WebViewController _controller;
  String? _paymentUrl;
  String? _error;
  bool _loading = true;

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
    _initiatePayment();
  }

  Future<void> _initiatePayment() async {
    try {
      print("Gửi yêu cầu MoMo Checkout:");
      print("orderId: ${widget.orderId}");
      print("totalPrice: ${widget.totalPrice}");
      print("userEmail: ${widget.userEmail}");
      print("selectedItems: ${widget.selectedItems}");

      final token = await _getToken();
      if (token == null) {
        setState(() {
          _loading = false;
          _error = "Không tìm thấy token. Vui lòng đăng nhập lại.";
        });
        return;
      }

      final selectedIds = widget.selectedItems
          .map((e) => e['id'].toString())
          .toList(); 

      final response = await http.post(
        Uri.parse('${Config.apiURL}/checkout/momo'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: jsonEncode({
          'orderId': widget.orderId,
          'userEmail': widget.userEmail,
          'totalPrice': widget.totalPrice.toInt(),
          'originalPrice': widget.originalPrice.toInt(),
          'selectedItems': widget.selectedItems, 
        }),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final payUrl = data['payUrl'];
        if (payUrl != null && payUrl.isNotEmpty) {
          print("Nhận được URL thanh toán: $payUrl");
          setState(() {
            _paymentUrl = payUrl;
            _loading = false;
          });
          _controller.loadRequest(Uri.parse(payUrl));
        } else {
          print("Không nhận được URL thanh toán từ hệ thống.");
          setState(() {
            _loading = false;
            _error = "Không thể khởi tạo thanh toán.";
          });
        }
      } else {
        print("Lỗi từ API: ${response.body}");
        setState(() {
          _loading = false;
          _error = "Lỗi khởi tạo thanh toán: ${response.body}";
        });
      }
    } catch (e) {
      print("Lỗi khi gọi API thanh toán: $e");
      setState(() {
        _loading = false;
        _error = "Lỗi xảy ra khi gọi API: $e";
      });
    }
  }

  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  void _handlePaymentSuccess() {
    print("Thanh toán thành công qua MoMo!");


    Navigator.pop(context, widget.selectedItems);
  }

  @override
  Widget build(BuildContext context) {
    final formattedPrice = NumberFormat.currency(locale: 'vi_VN', symbol: '₫')
        .format(widget.totalPrice);

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.purple,
        title: const Text("Thanh toán MoMo",
            style: TextStyle(color: Colors.white)),
        centerTitle: true,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child:
                      Text(_error!, style: const TextStyle(color: Colors.red)))
              : Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        children: [
                          Text("Mã đơn hàng: #${widget.orderId}",
                              style: const TextStyle(
                                  fontSize: 16, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 8),
                          Text("Tổng tiền: $formattedPrice",
                              style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.red)),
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
