// HotelPaymentScreen.dart
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Service_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/Data/model/promo_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:travel_app/config.dart';
import 'dart:math';
import 'package:travel_app/representation/screen/momoBookingRoom.dart';
import 'package:travel_app/representation/screen/vnpayBookingRoom.dart';

class HotelPaymentScreen extends StatefulWidget {
  final Room room;
  final DateTime startDate;
  final DateTime endDate;
  final HotelModel hotel;
  final List<HotelServiceModel> selectedServices;
  final String chuthich;

  const HotelPaymentScreen({
    Key? key,
    required this.room,
    required this.hotel,
    required this.startDate,
    required this.endDate,
    required this.selectedServices,
    required this.chuthich,
  }) : super(key: key);

  @override
  _HotelPaymentScreenState createState() => _HotelPaymentScreenState();
}

class _HotelPaymentScreenState extends State<HotelPaymentScreen> {
  String selectedPaymentMethod = "credit_card";
  bool isLoading = false;
  String? userId;
  late String bookingCode;
  TextEditingController _promoCodeController = TextEditingController();
  double discountAmount = 0.0;
  String promoMessage = "";
  List<PromoModel> availablePromos = [];
  PromoModel? selectedPromo;

  @override
  void initState() {
    super.initState();
    _loadUserId();
    bookingCode = _generateBookingCode();
    _fetchPromoCodes();
  }

  String _generateBookingCode() {
    final now = DateTime.now();
    final random = Random().nextInt(99999);
    return 'DP${now.millisecondsSinceEpoch}$random';
  }

  Future<void> _fetchPromoCodes() async {
    setState(() {
      isLoading = true;
    });

    try {
      final response = await http.get(
        Uri.parse('${Config.apiURL}/khuyenmai/adminHotel'),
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
      print('Error fetching promo codes: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Không thể tải danh sách mã khuyến mãi')),
      );
    } finally {
      setState(() {
        isLoading = false;
      });
    }
  }

  Future<void> _loadUserId() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    setState(() {
      userId = prefs.getString('userId');
    });

    if (userId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Không tìm thấy thông tin người dùng, vui lòng đăng nhập lại!')),
      );
      Navigator.pop(context);
    }
  }

  int get totalDays {
    int days = widget.endDate.difference(widget.startDate).inDays;
    return days == 0 ? 1 : days;
  }

  double get serviceTotal {
    return widget.selectedServices.fold(0.0, (sum, dv) => sum + dv.gia);
  }

  double get originalPrice {
    return (widget.room.gia * totalDays) + serviceTotal;
  }

  double get totalPrice {
    return max(originalPrice - discountAmount, 0);
  }

  Future<void> _applyPromoCode() async {
    final code = _promoCodeController.text.trim();
    if (code.isEmpty && selectedPromo == null) return;

    setState(() {
      isLoading = true;
      promoMessage = "";
    });

    try {
      final promoToApply = selectedPromo ?? 
          availablePromos.firstWhere((p) => p.tenKhuyenMai == code);

      if (promoToApply.ngayBatDau.isAfter(DateTime.now())) {
        throw Exception('Mã khuyến mãi chưa có hiệu lực');
      }

      if (promoToApply.ngayKetThuc.isBefore(DateTime.now())) {
        throw Exception('Mã khuyến mãi đã hết hạn');
      }

      if (originalPrice < 1000000 && promoToApply.dieuKienApDung.contains('1 triệu')) {
        throw Exception('Đơn hàng phải trên 1 triệu để áp dụng mã này');
      }

      setState(() {
        discountAmount = originalPrice * promoToApply.phanTramGiam / 100;
        promoMessage = "Áp dụng thành công: ${promoToApply.tenKhuyenMai} (Giảm ${promoToApply.phanTramGiam}%)";
        _promoCodeController.text = promoToApply.tenKhuyenMai;
      });
    } catch (e) {
      setState(() {
        discountAmount = 0;
        promoMessage = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      setState(() {
        isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.blue,
        title: const Text("Thanh Toán", style: TextStyle(color: Colors.white)),
        centerTitle: true,
      ),
      body: Stack(
        children: [
          SingleChildScrollView(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  const SizedBox(height: 10),
                  _buildBookingInfo(),
                  const SizedBox(height: 20),
                  _buildSelectedServices(),
                  const SizedBox(height: 20),
                  _buildPromoCodeSection(),
                  const SizedBox(height: 20),
                  _buildPaymentMethods(),
                  const SizedBox(height: 30),
                  _buildConfirmButton(),
                  const SizedBox(height: 30),
                ],
              ),
            ),
          ),
          if (isLoading) _buildLoadingOverlay(),
        ],
      ),
    );
  }

  Widget _buildBookingInfo() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text("Mã đặt phòng: #$bookingCode", 
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.blue)),
        const SizedBox(height: 10),
        Text("Khách sạn: ${widget.hotel.hotelName}", style: const TextStyle(fontSize: 18)),
        Text("Ngày nhận phòng: ${DateFormat('dd/MM/yyyy').format(widget.startDate)}", 
          style: const TextStyle(fontSize: 16)),
        Text("Ngày trả phòng: ${DateFormat('dd/MM/yyyy').format(widget.endDate)}", 
          style: const TextStyle(fontSize: 16)),
        const SizedBox(height: 10),
        Text("Số ngày ở: $totalDays ngày", style: const TextStyle(fontSize: 16)),
        Text(
          widget.chuthich.isEmpty
              ? "Không có chú thích"
              : "Chú thích: ${widget.chuthich}",
          style: TextStyle(fontSize: 16),
        ),
        const SizedBox(height: 10),
        const Text("Tổng tiền thanh toán", 
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 5),
        Text(NumberFormat.currency(locale: 'vi_VN', symbol: 'VND').format(totalPrice),
          style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold, color: Colors.red)),
      ],
    );
  }

  Widget _buildSelectedServices() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text("Dịch vụ đi kèm đã chọn:", 
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        if (widget.selectedServices.isEmpty)
          const Text("Không có dịch vụ nào được chọn.")
        else
          ...widget.selectedServices.map((dv) => ListTile(
                title: Text(dv.tenDichVu),
                trailing: Text(
                  NumberFormat.currency(locale: 'vi_VN', symbol: 'VND').format(dv.gia),
                  style: const TextStyle(color: Colors.green),
                ),
              )),
      ],
    );
  }

  Widget _buildPromoCodeSection() {
    return Card(
      elevation: 3,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text("Mã khuyến mãi", 
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            
            if (availablePromos.isNotEmpty)
              DropdownButtonFormField<PromoModel>(
                value: selectedPromo,
                decoration: InputDecoration(
                  border: OutlineInputBorder(),
                  labelText: 'Chọn mã khuyến mãi',
                ),
                items: availablePromos.map((promo) {
                  return DropdownMenuItem<PromoModel>(
                    value: promo,
                    child: Text(promo.displayText),
                  );
                }).toList(),
                onChanged: (PromoModel? value) {
                  setState(() {
                    selectedPromo = value;
                    if (value != null) {
                      _promoCodeController.text = value.tenKhuyenMai;
                      _applyPromoCode();
                    }
                  });
                },
              ),
            
            const SizedBox(height: 10),
            const Text("Hoặc nhập mã:", style: TextStyle(fontSize: 14)),
            
            TextField(
              controller: _promoCodeController,
              decoration: InputDecoration(
                border: OutlineInputBorder(),
                hintText: 'Nhập mã khuyến mãi',
                suffixIcon: IconButton(
                  icon: const Icon(Icons.check_circle, color: Colors.green),
                  onPressed: _applyPromoCode,
                ),
              ),
            ),
            
            if (selectedPromo != null) ...[
              const SizedBox(height: 10),
              Text("Mô tả: ${selectedPromo!.moTa}", style: TextStyle(fontSize: 12)),
              Text("Điều kiện: ${selectedPromo!.dieuKienApDung}", 
                style: TextStyle(fontSize: 12)),
              Text("HSD: ${DateFormat('dd/MM/yyyy').format(selectedPromo!.ngayKetThuc)}", 
                style: TextStyle(fontSize: 12)),
            ],
            
            if (promoMessage.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(promoMessage,
                  style: TextStyle(
                    color: discountAmount > 0 ? Colors.green : Colors.red,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentMethods() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text("Chọn phương thức thanh toán:", 
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        _paymentOptionTile(
          label: "Thẻ tín dụng / Thẻ ghi nợ", 
          value: "credit_card", 
          icon: Icons.credit_card, 
          color: Colors.blue),
        _paymentOptionTile(
          label: "Ví MoMo", 
          value: "momo", 
          icon: Icons.account_balance_wallet, 
          color: Colors.pink),
        _paymentOptionTile(
          label: "Thanh toán khi nhận phòng", 
          value: "cash", 
          icon: Icons.attach_money, 
          color: Colors.orange),
        _paymentOptionTile(
          label: "VNPay", 
          value: "vnpay", 
          icon: Icons.payment, 
          color: Colors.red),
      ],
    );
  }

  Widget _paymentOptionTile({
    required String label, 
    required String value, 
    required IconData icon, 
    required Color color
  }) {
    return ListTile(
      leading: Icon(icon, color: color),
      title: Text(label),
      trailing: Radio<String>(
        value: value,
        groupValue: selectedPaymentMethod,
        onChanged: (val) {
          setState(() {
            selectedPaymentMethod = val!;
          });
        },
      ),
    );
  }

  Widget _buildConfirmButton() {
    return Center(
      child: ElevatedButton(
        onPressed: isLoading ? null : _createBookingOrder,
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.blue,
          padding: const EdgeInsets.symmetric(horizontal: 50, vertical: 14),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
        child: const Text("Xác nhận thanh toán", 
          style: TextStyle(fontSize: 18, color: Colors.white)),
      ),
    );
  }

 Future<void> _createBookingOrder() async {
  if (userId == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Không tìm thấy thông tin khách hàng')),
    );
    return;
  }

  setState(() {
    isLoading = true;
  });

  try {
    final now = DateTime.now();
    final paymentDeadline = now.add(const Duration(minutes: 05)); // hạn thanh toán 15 phút

    final response = await http.post(
      Uri.parse('${Config.apiURL}${Config.donDatPhongAPI}'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        "userId": userId,
        "hotelId": widget.hotel.id,
        "roomId": widget.room.id,
        "roomType": widget.room.idLp,
        "startDate": widget.startDate.toIso8601String(),
        "endDate": widget.endDate.toIso8601String(),
        "totalPrice": totalPrice,
        "paymentMethod": selectedPaymentMethod,
        "orderId": bookingCode,
        "chuthich": widget.chuthich,
        "discount": discountAmount,
        "promoCode": selectedPromo?.id ?? _promoCodeController.text.trim(),
        "paymentStatus": "unpaid", // thêm trạng thái thanh toán
        "paymentDeadline": paymentDeadline.toIso8601String(), // thêm hạn thanh toán
        "services": widget.selectedServices.map((dv) => {
          "id": dv.id,
          "tenDichVu": dv.tenDichVu,
          "gia": dv.gia,
        }).toList(),
      }),
    );

    if (response.statusCode == 201) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đặt phòng thành công!')),
      );

      if (selectedPaymentMethod == "momo") {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => MoMoHotelPaymentScreen(
              bookingCode: bookingCode,
              userId: userId!,
              hotelId: widget.hotel.id,
              roomId: widget.room.id,
              roomType: widget.room.tenPhong,
              startDate: widget.startDate,
              endDate: widget.endDate,
              totalPrice: totalPrice,
            ),
          ),
        );
      }

      if (selectedPaymentMethod == "vnpay") {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => VNPayHotelPaymentScreen(
              bookingCode: bookingCode,
              userId: userId!,
              hotelId: widget.hotel.id,
              roomId: widget.room.id,
              roomType: widget.room.tenPhong,
              startDate: widget.startDate,
              endDate: widget.endDate,
              totalPrice: totalPrice,
            ),
          ),
        );
      }
    } else {
      final error = jsonDecode(response.body);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: ${error['message']}')),
      );
    }
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Có lỗi xảy ra: $e')),
    );
  } finally {
    setState(() {
      isLoading = false;
    });
  }
}

  Widget _buildLoadingOverlay() {
    return Container(
      color: Colors.black.withOpacity(0.3),
      child: const Center(child: CircularProgressIndicator(color: Colors.white)),
    );
  }
}