import 'package:flutter/material.dart';

class PaymentSuccessVNPayScreen extends StatefulWidget {
  const PaymentSuccessVNPayScreen({super.key});

  @override
  State<PaymentSuccessVNPayScreen> createState() => _PaymentSuccessVNPayScreenState();
}

class _PaymentSuccessVNPayScreenState extends State<PaymentSuccessVNPayScreen> {
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(seconds: 3), () {
      Navigator.pushNamedAndRemoveUntil(context, '/home_screen', (route) => false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Thanh toán VNPay thành công!")),
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // Vòng tròn với dấu tick
              Container(
                width: 120,
                height: 120,
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: SweepGradient(
                    colors: [Colors.blue, Colors.red],
                  ),
                ),
                child: const Center(
                  child: Icon(Icons.check, size: 60, color: Colors.white),
                ),
              ),
              const SizedBox(height: 40),
              const Text(
                'Thanh toán\nthành công',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 24,
                  color: Colors.blue,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
