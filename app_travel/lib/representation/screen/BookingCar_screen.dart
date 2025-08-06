import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/Data/model/promo_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/momoCar_payment.dart';
import 'package:travel_app/services/car_booking_service.dart';

class BookingCarScreen extends StatefulWidget {
  static const String routeName = '/booking_car';

  const BookingCarScreen({Key? key}) : super(key: key);

  @override
  _BookingCarScreenState createState() => _BookingCarScreenState();
}

class _BookingCarScreenState extends State<BookingCarScreen> {
  final _formKey = GlobalKey<FormState>();
  int _numberOfGuests = 1;
  String _email = '';
  String? _specialRequest;
  bool _isLoading = false;
  bool _isPromoLoading = false;
  bool _isLoggedIn = false;
  String? _userId;
  String? _userName;
  String? _userPhone;
  String? _userEmail;

  final TextEditingController _promoCodeController = TextEditingController();
  final TextEditingController _pickupLocationController =
      TextEditingController();
  final TextEditingController _dropoffLocationController =
      TextEditingController();
  DateTime? _pickupDate;
  DateTime? _dropoffDate;
  List<PromoModel> availablePromos = [];
  PromoModel? selectedPromo;
  String promoMessage = '';
  double discountPercentage = 0.0;
  String? selectedPaymentMethod;

  List<TextEditingController> _nameControllers = [];
  List<TextEditingController> _phoneControllers = [];

  static const Color primaryColor = Colors.blueAccent;
  static const Color accentColor = Colors.teal;
  static const Color backgroundColor = Color(0xFFF5F7FA);
  static const Color textColor = Colors.black87;

  @override
  void initState() {
    super.initState();
    _fetchPromoCodes();
    _checkLoginStatus();
    _initGuestForms();
  }

  void _initGuestForms() {
    _nameControllers = List.generate(
      _numberOfGuests,
      (i) => TextEditingController(
          text: i == 0 && _userName != null ? _userName : ''),
    );
    _phoneControllers = List.generate(
      _numberOfGuests,
      (i) => TextEditingController(
          text: i == 0 && _userPhone != null ? _userPhone : ''),
    );
  }

  Future<void> _checkLoginStatus() async {
    final prefs = await SharedPreferences.getInstance();
    final userId = prefs.getString('userId');
    final userEmail = prefs.getString('userEmail');
    final userName = prefs.getString('userName');
    final userPhone = prefs.getString('userPhone');

    setState(() {
      _isLoggedIn = userId != null;
      _userId = userId;
      _userEmail = userEmail;
      _userName = userName;
      _userPhone = userPhone;
      _initGuestForms();
    });
  }

  Future<void> _fetchPromoCodes() async {
    setState(() => _isPromoLoading = true);

    try {
      final response = await http.get(
        Uri.parse('${Config.apiURL}/khuyenmai/carRental'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        setState(() {
          availablePromos = (jsonDecode(response.body) as List)
              .map((item) => PromoModel.fromJson(item))
              .toList();
        });
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(
                  'Lỗi tải mã khuyến mãi: ${response.statusCode} - ${response.body}')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi kết nối khi tải mã khuyến mãi: $e')),
      );
    } finally {
      setState(() => _isPromoLoading = false);
    }
  }

  void _applyPromoCode() {
    final code = _promoCodeController.text.trim();
    final foundPromo = availablePromos.firstWhere(
      (promo) => promo.tenKhuyenMai == code,
      orElse: () => PromoModel.empty(),
    );

    setState(() {
      if (foundPromo.isValid) {
        selectedPromo = foundPromo;
        discountPercentage = (foundPromo.phanTramGiam ?? 0) / 100;
        promoMessage = 'Áp dụng thành công! Giảm ${discountPercentage * 100}%';
      } else {
        selectedPromo = null;
        discountPercentage = 0;
        promoMessage = 'Mã không hợp lệ';
      }
    });
  }

  Future<void> _selectDate(BuildContext context, bool isPickup) async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime.now(),
      lastDate: DateTime(2026),
    );
    if (picked != null) {
      setState(() {
        if (isPickup) {
          _pickupDate = picked;
        } else {
          _dropoffDate = picked;
        }
      });
    }
  }

  Widget _buildPromoSection() {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ExpansionTile(
        title: const Text(
          'Mã khuyến mãi',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            color: primaryColor,
            fontSize: 16,
          ),
        ),
        initiallyExpanded: false,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (_isPromoLoading)
                  const LinearProgressIndicator(
                    color: primaryColor,
                    backgroundColor: Colors.grey,
                  )
                else
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TextField(
                        controller: _promoCodeController,
                        decoration: InputDecoration(
                          hintText: 'Nhập mã',
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                          suffixIcon: IconButton(
                            icon: const Icon(Icons.check, color: accentColor),
                            onPressed: _applyPromoCode,
                          ),
                          filled: true,
                          fillColor: Colors.white,
                        ),
                      ),
                      if (promoMessage.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Text(
                            promoMessage,
                            style: TextStyle(
                              color: discountPercentage > 0
                                  ? Colors.green
                                  : Colors.red,
                              fontSize: 14,
                            ),
                          ),
                        ),
                      const SizedBox(height: 16),
                      if (availablePromos.isNotEmpty) ...[
                        const Text(
                          'Khuyến mãi hiện có:',
                          style: TextStyle(
                              fontWeight: FontWeight.bold, fontSize: 14),
                        ),
                        const SizedBox(height: 8),
                        ListView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: availablePromos.length,
                          itemBuilder: (context, index) {
                            final promo = availablePromos[index];
                            return InkWell(
                              onTap: () {
                                setState(() {
                                  _promoCodeController.text =
                                      promo.tenKhuyenMai ?? '';
                                  _applyPromoCode();
                                });
                              },
                              child: Padding(
                                padding:
                                    const EdgeInsets.symmetric(vertical: 4),
                                child: Text(
                                  '${promo.tenKhuyenMai ?? 'N/A'} - Giảm ${promo.phanTramGiam?.toStringAsFixed(0)}%',
                                  style: const TextStyle(
                                      color: Colors.blueGrey, fontSize: 14),
                                ),
                              ),
                            );
                          },
                        ),
                      ] else if (!_isPromoLoading) ...[
                        const Text(
                          'Không có khuyến mãi hiện có.',
                          style: TextStyle(color: Colors.grey, fontSize: 14),
                        ),
                      ],
                    ],
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentMethodSection() {
    final paymentMethods = [
      {'method': 'Tiền mặt', 'icon': Icons.money},
      {'method': 'VNPay', 'icon': Icons.credit_card},
      {'method': 'MoMo', 'icon': Icons.payment},
    ];

    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Phương thức thanh toán',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                color: primaryColor,
                fontSize: 16,
              ),
            ),
            const SizedBox(height: 12),
            ...paymentMethods.map((payment) {
              return RadioListTile<String>(
                title: Row(
                  children: [
                    Icon(
                      payment['icon'] as IconData,
                      color: accentColor,
                      size: 24,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      payment['method'] as String,
                      style: const TextStyle(fontSize: 14, color: textColor),
                    ),
                  ],
                ),
                value: payment['method'] as String,
                groupValue: selectedPaymentMethod,
                onChanged: (value) {
                  setState(() {
                    selectedPaymentMethod = value;
                  });
                },
                activeColor: accentColor,
                contentPadding: EdgeInsets.zero,
              );
            }).toList(),
            if (selectedPaymentMethod == null)
              const Text(
                'Vui lòng chọn phương thức thanh toán',
                style: TextStyle(color: Colors.red, fontSize: 12),
              ),
          ],
        ),
      ),
    );
  }

  List<Widget> _buildGuestForms() {
    List<Widget> forms = [];
    for (int i = 0; i < _numberOfGuests; i++) {
      forms.addAll([
        Text(
          'Thông tin khách ${i + 1}',
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            color: primaryColor,
            fontSize: 16,
          ),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: _nameControllers[i],
          decoration: InputDecoration(
            labelText: 'Họ tên',
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
            ),
            filled: true,
            fillColor: Colors.white,
            prefixIcon: const Icon(Icons.person, color: accentColor),
          ),
          validator: (value) =>
              value?.isEmpty ?? true ? 'Vui lòng nhập tên' : null,
        ),
        const SizedBox(height: 16),
        TextFormField(
          controller: _phoneControllers[i],
          decoration: InputDecoration(
            labelText: 'Số điện thoại',
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
            ),
            filled: true,
            fillColor: Colors.white,
            prefixIcon: const Icon(Icons.phone, color: accentColor),
          ),
          keyboardType: TextInputType.phone,
          validator: (value) {
            if (value?.isEmpty ?? true) return 'Vui lòng nhập số điện thoại';
            if (!RegExp(r'^\d{10}$').hasMatch(value!)) {
              return 'Số điện thoại không hợp lệ';
            }
            return null;
          },
        ),
        const SizedBox(height: 16),
      ]);
    }
    return forms;
  }

  Widget _buildLoggedInUserInfo() {
    if (_isLoggedIn && _userName != null && _userPhone != null) {
      return Card(
        elevation: 4,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Thông tin tài khoản đã đăng nhập',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: primaryColor,
                  fontSize: 16,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  const Icon(Icons.person, color: accentColor, size: 24),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Tên: $_userName',
                      style: const TextStyle(fontSize: 14, color: textColor),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  const Icon(Icons.phone, color: accentColor, size: 24),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Số điện thoại: $_userPhone',
                      style: const TextStyle(fontSize: 14, color: textColor),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    }
    return const SizedBox.shrink();
  }

  Widget _buildRentalDetailsForm() {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Chi tiết thuê xe',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                color: primaryColor,
                fontSize: 16,
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _pickupLocationController,
              decoration: InputDecoration(
                labelText: 'Địa điểm nhận xe',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                filled: true,
                fillColor: Colors.white,
                prefixIcon: const Icon(Icons.location_on, color: accentColor),
              ),
              validator: (value) => value?.isEmpty ?? true
                  ? 'Vui lòng nhập địa điểm nhận xe'
                  : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _dropoffLocationController,
              decoration: InputDecoration(
                labelText: 'Địa điểm trả xe',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                filled: true,
                fillColor: Colors.white,
                prefixIcon: const Icon(Icons.location_off, color: accentColor),
              ),
              validator: (value) => value?.isEmpty ?? true
                  ? 'Vui lòng nhập địa điểm trả xe'
                  : null,
            ),
            const SizedBox(height: 16),
            InkWell(
              onTap: () => _selectDate(context, true),
              child: InputDecorator(
                decoration: InputDecoration(
                  labelText: 'Ngày nhận xe',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  filled: true,
                  fillColor: Colors.white,
                  prefixIcon:
                      const Icon(Icons.calendar_today, color: accentColor),
                ),
                child: Text(
                  _pickupDate == null
                      ? 'Chọn ngày'
                      : DateFormat('dd/MM/yyyy').format(_pickupDate!),
                  style: const TextStyle(fontSize: 14, color: textColor),
                ),
              ),
            ),
            if (_pickupDate == null)
              const Text(
                'Vui lòng chọn ngày nhận xe',
                style: TextStyle(color: Colors.red, fontSize: 12),
              ),
            const SizedBox(height: 16),
            InkWell(
              onTap: () => _selectDate(context, false),
              child: InputDecorator(
                decoration: InputDecoration(
                  labelText: 'Ngày trả xe',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  filled: true,
                  fillColor: Colors.white,
                  prefixIcon:
                      const Icon(Icons.calendar_today, color: accentColor),
                ),
                child: Text(
                  _dropoffDate == null
                      ? 'Chọn ngày'
                      : DateFormat('dd/MM/yyyy').format(_dropoffDate!),
                  style: const TextStyle(fontSize: 14, color: textColor),
                ),
              ),
            ),
            if (_dropoffDate == null)
              const Text(
                'Vui lòng chọn ngày trả xe',
                style: TextStyle(color: Colors.red, fontSize: 12),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildContactForm() {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ExpansionTile(
        title: const Text(
          'Thông tin liên hệ',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            color: primaryColor,
            fontSize: 16,
          ),
        ),
        initiallyExpanded: false,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                ..._buildGuestForms(),
                TextFormField(
                  decoration: InputDecoration(
                    labelText: 'Email',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    filled: true,
                    fillColor: Colors.white,
                    prefixIcon: const Icon(Icons.email, color: accentColor),
                  ),
                  keyboardType: TextInputType.emailAddress,
                  validator: (value) {
                    if (value?.isEmpty ?? true) return 'Vui lòng nhập email';
                    if (!_isLoggedIn &&
                        !RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$')
                            .hasMatch(value!)) {
                      return 'Email không hợp lệ';
                    }
                    return null;
                  },
                  onSaved: (value) => _email = value!,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  decoration: InputDecoration(
                    labelText: 'Yêu cầu đặc biệt (tùy chọn)',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    filled: true,
                    fillColor: Colors.white,
                    prefixIcon: const Icon(Icons.note, color: accentColor),
                  ),
                  maxLines: 3,
                  onSaved: (value) => _specialRequest = value,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _submitBooking(CarItem car, double finalPrice) async {
    if (!_formKey.currentState!.validate()) return;
    if (_pickupDate == null || _dropoffDate == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng chọn ngày nhận và trả xe')),
      );
      return;
    }
    if (_dropoffDate!.isBefore(_pickupDate!)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Ngày trả xe phải sau ngày nhận xe')),
      );
      return;
    }
    if (selectedPaymentMethod == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng chọn phương thức thanh toán')),
      );
      return;
    }

    _formKey.currentState!.save();

    setState(() => _isLoading = true);

    try {
      if (_userId == null) {
        throw Exception('Vui lòng đăng nhập để đặt xe');
      }

      final emailToSend = _isLoggedIn ? _userEmail ?? _email : _email;
      // Tính ngày chỉ dựa trên ngày, bỏ phần giờ
final pickupDateOnly = DateTime(_pickupDate!.year, _pickupDate!.month, _pickupDate!.day);
final dropoffDateOnly = DateTime(_dropoffDate!.year, _dropoffDate!.month, _dropoffDate!.day);

// Thời gian thuê (có thể +1 nếu bạn muốn tính luôn ngày trả)
final durationDays = dropoffDateOnly.difference(pickupDateOnly).inDays ;

// Tính tiền
final originalPrice = car.price * durationDays;

      print("Giá xe: ${car.price}");
      print("Số ngày thuê: $durationDays");
      print("Giá gốc: $originalPrice");

      final response = await CarBookingService.createCarBooking(
        carId: car.id,
        userId: _userId!,
        pickupLocation: _pickupLocationController.text,
        dropoffLocation: _dropoffLocationController.text,
        pickupDate: _pickupDate!,
        dropoffDate: _dropoffDate!,
        numberOfGuests: _numberOfGuests,
        totalPrice: finalPrice,
        originalPrice: originalPrice.toDouble(),
        discountPercentage: discountPercentage,
        specialRequest: _specialRequest,
        promoCode: selectedPromo?.tenKhuyenMai,
        paymentMethod: selectedPaymentMethod,
      );

      if (response['success']) {
        final bookingData = response['data'];
        final carBookingId = bookingData['_id'] as String?;
        final bookingCode =
            carBookingId ?? 'CAR${DateTime.now().millisecondsSinceEpoch}';

        if (selectedPaymentMethod == 'VNPay') {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Chuyển hướng đến VNPay...')),
          );
          // TODO: Implement VNPayCarPaymentScreen navigation
          // Navigator.push(
          //   context,
          //   MaterialPageRoute(
          //     builder: (context) => VNPayCarPaymentScreen(
          //       bookingCode: bookingCode,
          //       email: emailToSend,
          //       carId: car.id,
          //       id: carBookingId ?? '',
          //       name: car.title,
          //       totalPrice: finalPrice,
          //     ),
          //   ),
          // );
        } else if (selectedPaymentMethod == 'MoMo') {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => MoMoCarPaymentScreen(
                bookingCode: bookingCode,
                email: emailToSend,
                carId: car.id,
                id: carBookingId ?? '',
                name: car.title,
                totalPrice: finalPrice,
              ),
            ),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Đặt xe thành công!')),
          );
          Navigator.pop(context);
        }
      } else {
        throw Exception(response['error']);
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: $e')),
      );
    } finally {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final CarItem? car = args?['car'] as CarItem?;

    if (car == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Lỗi')),
        body: const Center(child: Text('Thông tin không hợp lệ')),
      );
    }

   final durationDays = _pickupDate != null && _dropoffDate != null
    ? _dropoffDate!.difference(_pickupDate!).inDays
    : 1;

final totalPrice = car.price * durationDays;
final discountedPrice = totalPrice * (1 - discountPercentage);

print('Ngày nhận: $_pickupDate');
print('Ngày trả: $_dropoffDate');
print('Số ngày thuê: $durationDays');
print('Giá gốc: $totalPrice');
print('Giá sau khuyến mãi: $discountedPrice');

    return Scaffold(
      backgroundColor: backgroundColor,
      appBar: AppBar(
        title: const Text(
          'Đặt xe',
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 20),
        ),
        backgroundColor: primaryColor,
        elevation: 0,
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildLoggedInUserInfo(),
              Card(
                elevation: 4,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12)),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.directions_car,
                              color: accentColor, size: 24),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              car.title,
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: textColor,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Loại xe: ${car.type}',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Nhà cung cấp: ${car.provider}',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Số chỗ ngồi: ${car.seats}',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Hành lý: ${car.bags} túi',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Giá: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(car.price)}/ngày',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Có tài xế: ${car.withDriver ? 'Có' : 'Không'}',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Số khách: $_numberOfGuests',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Thời gian thuê: $durationDays ngày',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Tổng tiền: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(totalPrice)}',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      if (discountPercentage > 0) ...[
                        const SizedBox(height: 8),
                        Text(
                          'Giảm giá: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(totalPrice * discountPercentage)}',
                          style: const TextStyle(
                              fontSize: 14, color: Colors.green),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Thành tiền: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(discountedPrice)}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: accentColor,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Card(
                elevation: 4,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12)),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: DropdownButtonFormField<int>(
                    value: _numberOfGuests,
                    items: List.generate(car.seats, (index) => index + 1)
                        .map((e) => DropdownMenuItem(
                            value: e,
                            child: Text('$e người',
                                style: const TextStyle(fontSize: 14))))
                        .toList(),
                    onChanged: (value) {
                      setState(() {
                        _numberOfGuests = value!;
                        while (_nameControllers.length < _numberOfGuests) {
                          _nameControllers.add(TextEditingController());
                          _phoneControllers.add(TextEditingController());
                        }
                        while (_nameControllers.length > _numberOfGuests) {
                          _nameControllers.removeLast();
                          _phoneControllers.removeLast();
                        }
                      });
                    },
                    decoration: InputDecoration(
                      labelText: 'Số lượng khách',
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                      filled: true,
                      fillColor: Colors.white,
                      prefixIcon: const Icon(Icons.group, color: accentColor),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              _buildRentalDetailsForm(),
              const SizedBox(height: 16),
              _buildPromoSection(),
              const SizedBox(height: 16),
              _buildPaymentMethodSection(),
              const SizedBox(height: 16),
              _buildContactForm(),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isLoading
                      ? null
                      : () => _submitBooking(car, discountedPrice),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: primaryColor,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    elevation: 4,
                  ),
                  child: _isLoading
                      ? const CircularProgressIndicator(color: Colors.white)
                      : const Text(
                          'XÁC NHẬN ĐẶT XE',
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
