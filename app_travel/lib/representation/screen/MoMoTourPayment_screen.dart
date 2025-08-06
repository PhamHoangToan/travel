import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:travel_app/services/tour_service.dart';
import 'package:webview_flutter/webview_flutter.dart';

class MoMoTourPaymentScreen extends StatefulWidget {
  final String bookingCode;
  final String email;
  final String tourName;
  final double totalPrice;

  final String tourId;
  final String optionId;
  final String userId;
  final int adultCount;
  final int childCount;

  const MoMoTourPaymentScreen({
    Key? key,
    required this.bookingCode,
    required this.email,
    required this.tourName,
    required this.totalPrice,
    required this.tourId,
    required this.optionId,
    required this.userId,
    required this.adultCount,
    required this.childCount,
  }) : super(key: key);

  @override
  State<MoMoTourPaymentScreen> createState() => _MoMoTourPaymentScreenState();
}

class _MoMoTourPaymentScreenState extends State<MoMoTourPaymentScreen> {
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
      final payUrl = await TourService.processTourMoMoPayment(
        tourId: widget.tourId,
        optionId: widget.optionId,
        userId: widget.userId,
        userEmail: widget.email,
        adultCount: widget.adultCount,
        childCount: widget.childCount,
        paymentMethod: 'MoMo',
        totalAmount: widget.totalPrice.toInt(),
      );

      if (payUrl != null && payUrl.isNotEmpty) {
        setState(() {
          _paymentUrl = payUrl;
          _loading = false;
        });
        _controller.loadRequest(Uri.parse(payUrl));
      } else {
        setState(() {
          _loading = false;
          _error = "Không thể khởi tạo thanh toán.";
        });
      }
    } catch (e) {
      setState(() {
        _loading = false;
        _error = "Lỗi khi gọi API: $e";
      });
    }
  }

  void _handlePaymentSuccess() {
    Navigator.pushNamedAndRemoveUntil(
        context, '/home_screen', (route) => false);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Thanh toán tour thành công!")),
    );
  }

  @override
  Widget build(BuildContext context) {
    final formattedPrice = NumberFormat.currency(locale: 'vi_VN', symbol: '₫')
        .format(widget.totalPrice);

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.pink,
        title: const Text("Thanh toán Tour MoMo",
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
                          Text("Mã đặt tour: #${widget.bookingCode}",
                              style: const TextStyle(
                                  fontSize: 16, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 8),
                          Text("Tổng tiền: $formattedPrice",
                              style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.red)),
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
