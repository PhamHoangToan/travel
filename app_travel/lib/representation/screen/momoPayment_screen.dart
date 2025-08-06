import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/bookingDetails_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/services/booking_sevice.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:travel_app/representation/screen/PaymentSuccess_screen.dart';

class MoMoPaymentScreen extends StatefulWidget {
  final String orderId;
  final int totalPrice;
   final FlightModel flightInfo;
  final BookingDetails bookingDetails;
  final String email;
  const MoMoPaymentScreen({Key? key,required this.flightInfo,
    required this.bookingDetails,  required this.email,required this.orderId, required this.totalPrice})
      : super(key: key);

  @override
  _MoMoPaymentScreenState createState() => _MoMoPaymentScreenState();
}

class _MoMoPaymentScreenState extends State<MoMoPaymentScreen> {
  late WebViewController _controller;
  String? paymentUrl;

  @override
  void initState() {
    super.initState();
    _initWebView();
    _processMoMoPayment();
  }

  void _initWebView() {
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (String url) {
          if (url.contains("return")) {
            _handlePaymentSuccess();
          }
        },
      ));
  }

  Future<void> _processMoMoPayment() async {
    if (widget.bookingDetails.passengers.isEmpty) {
    print(" Không có hành khách nào trong bookingDetails!");
    return;
  }

 
  print(" Email gửi đến backend: $widget.email");
    String? url = await BookingService.processMoMoPayment(
    widget.orderId,
    widget.totalPrice,
     widget.email
    // Thêm flightId vào đây
  );

    if (url != null) {
      setState(() {
        paymentUrl = url;
      });

      _controller.loadRequest(Uri.parse(paymentUrl!));
    } else {
      print("Lỗi khi lấy URL thanh toán MoMo!");
    }
  }

  void _handlePaymentSuccess() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(
        builder: (context) => PaymentSuccessScreen(qrCodeData: "MoMo Payment Success"),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Thanh toán MoMo")),
      body: paymentUrl == null
          ? Center(child: CircularProgressIndicator())
          : WebViewWidget(controller: _controller),
    );
  }
}
