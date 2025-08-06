import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import 'dart:convert';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:travel_app/Data/model/bookingDetails_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/promo_model.dart';
import 'package:travel_app/representation/screen/PaymentSuccess_screen.dart';
import 'package:travel_app/representation/screen/momoPayment_screen.dart';
import 'package:travel_app/services/booking_sevice.dart';
import 'package:travel_app/config.dart';

class PaymentScreen extends StatefulWidget {
  final FlightModel flightInfo;
  final BookingDetails bookingDetails;
  final String email;
  final String orderId;
  final int totalPrice;

  const PaymentScreen({
    Key? key,
    required this.flightInfo,
    required this.bookingDetails,
    required this.email,
    required this.orderId,
    required this.totalPrice,
  }) : super(key: key);

  @override
  _PaymentScreenState createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  String selectedPaymentMethod = "Ví điện tử";
  bool isLoading = false;
  double discountAmount = 0.0;
  String promoMessage = "";
  List<PromoModel> availablePromos = [];
  PromoModel? selectedPromo;
  final TextEditingController _promoCodeController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _fetchPromoCodes();
  }

  Future<void> _fetchPromoCodes() async {
  setState(() => isLoading = true);

  try {
    final response = await http.get(
      Uri.parse('${Config.apiURL}/khuyenmai/admin'), // Sử dụng endpoint mới
      headers: {'Content-Type': 'application/json'},
    );

    if (response.statusCode == 200) {
      final List<dynamic> data = jsonDecode(response.body);
      setState(() {
        availablePromos = data.map((item) => PromoModel.fromJson(item)).toList();
      });
    } else {
      throw Exception('Failed to load promo codes');
    }
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Không thể tải mã khuyến mãi: ${e.toString()}')),
    );
  } finally {
    setState(() => isLoading = false);
  }
}
  Future<void> _applyPromoCode() async {
    final code = _promoCodeController.text.trim();
    if (code.isEmpty && selectedPromo == null) return;

    setState(() {
      isLoading = true;
      promoMessage = "";
    });

    try {
      final promoToApply = selectedPromo ?? availablePromos.firstWhere((p) => p.tenKhuyenMai == code);

      // Validate promo code
      if (promoToApply.ngayBatDau.isAfter(DateTime.now())) {
        throw Exception('Mã chưa có hiệu lực');
      }
      if (promoToApply.ngayKetThuc.isBefore(DateTime.now())) {
        throw Exception('Mã đã hết hạn');
      }
      if (widget.totalPrice < 1000000 && promoToApply.dieuKienApDung.contains('1 triệu')) {
        throw Exception('Đơn hàng tối thiểu 1 triệu');
      }

      setState(() {
        discountAmount = widget.totalPrice * promoToApply.phanTramGiam / 100;
        promoMessage = "Áp dụng thành công: Giảm ${promoToApply.phanTramGiam}%";
        _promoCodeController.text = promoToApply.tenKhuyenMai;
      });
    } catch (e) {
      setState(() {
        discountAmount = 0;
        promoMessage = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      setState(() => isLoading = false);
    }
  }

  Future<void> processPayment() async {
    setState(() => isLoading = true);

    try {
      if (selectedPaymentMethod == "Ví điện tử") {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => MoMoPaymentScreen(
              orderId: widget.orderId,
              email: widget.email,
              totalPrice: (widget.totalPrice - discountAmount).toInt(),
              flightInfo: widget.flightInfo,
              bookingDetails: widget.bookingDetails,
            ),
          ),
        );
      } else {
        final qrCode = await BookingService.processPayment(widget.bookingDetails);
        if (qrCode != null) {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => PaymentSuccessScreen(
                qrCodeData: qrCode,
                
              ),
            ),
          );
        }
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi thanh toán: ${e.toString()}')),
      );
    } finally {
      if (mounted) setState(() => isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final totalPrice = (widget.totalPrice * 27000) - discountAmount;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Thanh toán'),
        centerTitle: true,
      ),
      body: Stack(
        children: [
          SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                _buildFlightInfoCard(),
                const SizedBox(height: 16),
                _buildPromoCodeCard(),
                const SizedBox(height: 16),
                _buildPaymentMethodCard(),
                const SizedBox(height: 24),
                _buildPriceSummary(totalPrice),
                const SizedBox(height: 16),
                _buildPaymentButton(),
              ],
            ),
          ),
          if (isLoading) _buildLoadingOverlay(),
        ],
      ),
    );
  }

  Widget _buildFlightInfoCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Thông tin chuyến bay',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            _buildInfoRow('Chuyến bay:', 
              '${widget.flightInfo.departure} → ${widget.flightInfo.destination}'),
            _buildInfoRow('Hãng hàng không:', widget.flightInfo.airlineName),
            _buildInfoRow('Loại vé:', 
              widget.flightInfo.ticketTypes.map((e) => e.name).join(', ')),
            const Divider(height: 24),
            const Text(
              'Hành khách:',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            ...widget.bookingDetails.passengers
                .map((p) => Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text('• ${p.name} (${p.email})'),
                    ))
                .toList(),
          ],
        ),
      ),
    );
  }

  Widget _buildPromoCodeCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Mã khuyến mãi',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            
            if (availablePromos.isNotEmpty)
              DropdownButtonFormField<PromoModel>(
                value: selectedPromo,
                isExpanded: true,
                decoration: InputDecoration(
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                    borderSide: BorderSide(color: Colors.grey.shade400),
                  ),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                  labelText: 'Chọn mã',
                  labelStyle: const TextStyle(fontSize: 14),
                ),
                items: availablePromos.map((promo) => DropdownMenuItem(
                  value: promo,
                  child: Text(
                    promo.displayText,
                    overflow: TextOverflow.ellipsis,
                  ),
                )).toList(),
                onChanged: (value) {
                  setState(() {
                    selectedPromo = value;
                    if (value != null) {
                      _promoCodeController.text = value.tenKhuyenMai;
                      _applyPromoCode();
                    }
                  });
                },
              ),
            
            const SizedBox(height: 12),
            TextField(
              controller: _promoCodeController,
              decoration: InputDecoration(
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                  borderSide: BorderSide(color: Colors.grey.shade400),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                labelText: 'Nhập mã khuyến mãi',
                suffixIcon: IconButton(
                  icon: const Icon(Icons.check, color: Colors.green),
                  onPressed: _applyPromoCode,
                ),
              ),
            ),
            
            if (promoMessage.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(
                  promoMessage,
                  style: TextStyle(
                    color: discountAmount > 0 ? Colors.green : Colors.red,
                  ),
                ),
              ),
            
            if (selectedPromo != null) ...[
              const SizedBox(height: 12),
              _buildPromoDetail('Mô tả:', selectedPromo!.moTa),
              _buildPromoDetail('Điều kiện:', selectedPromo!.dieuKienApDung),
              _buildPromoDetail('HSD:', 
                DateFormat('dd/MM/yyyy').format(selectedPromo!.ngayKetThuc)),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentMethodCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Phương thức thanh toán',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            ...['Ví điện tử', 'Thẻ tín dụng', 'Tiền mặt'].map((method) => RadioListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(method),
              value: method,
              groupValue: selectedPaymentMethod,
              onChanged: (value) => setState(() => selectedPaymentMethod = value.toString()),
            )).toList(),
          ],
        ),
      ),
    );
  }

  Widget _buildPriceSummary(double totalPrice) {
    return Column(
      children: [
        if (discountAmount > 0) ...[
          _buildPriceRow(
            'Tổng tiền:', 
            NumberFormat.currency(locale: 'vi_VN', symbol: '₫').format(widget.totalPrice * 27000),
            isOriginal: true,
          ),
          _buildPriceRow(
            'Giảm giá:', 
            '-${NumberFormat.currency(locale: 'vi_VN', symbol: '₫').format(discountAmount)}',
            isDiscount: true,
          ),
          const Divider(height: 16),
        ],
        _buildPriceRow(
          'Thành tiền:', 
          NumberFormat.currency(locale: 'vi_VN', symbol: '₫').format(totalPrice),
          isTotal: true,
        ),
      ],
    );
  }

  Widget _buildPaymentButton() {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton(
        onPressed: isLoading ? null : processPayment,
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.blueAccent,
          padding: const EdgeInsets.symmetric(vertical: 16),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        child: isLoading
            ? const SizedBox(
                width: 24,
                height: 24,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: Colors.white,
                ),
              )
            : Text(
                'Thanh toán ${selectedPaymentMethod.toLowerCase()}',
                style: const TextStyle(fontSize: 16),
              ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }

  Widget _buildPromoDetail(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: RichText(
        text: TextSpan(
          style: const TextStyle(fontSize: 13, color: Colors.black87),
          children: [
            TextSpan(
              text: '$label ',
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
            TextSpan(text: value),
          ],
        ),
      ),
    );
  }

  Widget _buildPriceRow(String label, String value, {
    bool isOriginal = false,
    bool isDiscount = false,
    bool isTotal = false,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: isTotal ? 15 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
              decoration: isOriginal ? TextDecoration.lineThrough : null,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: isTotal ? 16 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
              color: isDiscount ? Colors.green : (isTotal ? Colors.blueAccent : null),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLoadingOverlay() {
    return Container(
      color: Colors.black.withOpacity(0.3),
      child: const Center(
        child: CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation(Colors.white),
        ),
      ),
    );
  }
}