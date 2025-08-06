import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/promo_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/momoCabin_payment.dart';
import 'package:travel_app/representation/screen/vnp_booking_cabin.dart';
import 'package:travel_app/services/bookingCabin_sevice.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

class BookingCabinScreen extends StatefulWidget {
  static const String routeName = '/booking';

  const BookingCabinScreen({Key? key}) : super(key: key);

  @override
  _BookingCabinScreenState createState() => _BookingCabinScreenState();
}

class _BookingCabinScreenState extends State<BookingCabinScreen> {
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
  List<PromoModel> availablePromos = [];
  PromoModel? selectedPromo;
  String promoMessage = '';
  double discountPercentage = 0.0;
  String? selectedPaymentMethod;

  List<TextEditingController> _nameControllers = [];
  List<TextEditingController> _phoneControllers = [];

  // Define a consistent color scheme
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
    _nameControllers = List.generate(_numberOfGuests, (i) => TextEditingController(text: i == 0 && _userName != null ? _userName : ''));
    _phoneControllers = List.generate(_numberOfGuests, (i) => TextEditingController(text: i == 0 && _userPhone != null ? _userPhone : ''));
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
        Uri.parse('${Config.apiURL}/khuyenmai/adminYacht'),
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
          SnackBar(content: Text('Lỗi tải mã khuyến mãi: ${response.statusCode} - ${response.body}')),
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
                              color: discountPercentage > 0 ? Colors.green : Colors.red,
                              fontSize: 14,
                            ),
                          ),
                        ),
                      const SizedBox(height: 16),
                      if (availablePromos.isNotEmpty) ...[
                        const Text(
                          'Khuyến mãi hiện có:',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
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
                                  _promoCodeController.text = promo.tenKhuyenMai ?? '';
                                  _applyPromoCode();
                                });
                              },
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 4),
                                child: Text(
                                  '${promo.tenKhuyenMai ?? 'N/A'} - Giảm ${promo.phanTramGiam?.toStringAsFixed(0)}%',
                                  style: const TextStyle(color: Colors.blueGrey, fontSize: 14),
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
          validator: (value) => value?.isEmpty ?? true ? 'Vui lòng nhập tên' : null,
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
                    if (!_isLoggedIn && !RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$').hasMatch(value!)) {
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

  Future<void> _submitBooking(Cabin cabin, String scheduleId, double finalPrice) async {
    if (!_formKey.currentState!.validate()) return;
    _formKey.currentState!.save();

    setState(() => _isLoading = true);

    try {
      if (_userId == null) {
        throw Exception('Vui lòng đăng nhập để đặt phòng');
      }

      final emailToSend = _isLoggedIn ? _userEmail ?? _email : _email;

      final booking = await BookingCabinService.bookCabin(
        cabinId: cabin.id!,
        scheduleId: scheduleId,
        userId: _userId!,
        numberOfGuests: _numberOfGuests,
        price: finalPrice,
        originalPrice: (cabin.price ?? 0) * _numberOfGuests,
        discountPercentage: discountPercentage,
        specialRequest: _specialRequest,
        paymentMethod: selectedPaymentMethod ?? 'Tiền mặt',
        promoCode: selectedPromo?.tenKhuyenMai,
      );

      if (selectedPaymentMethod == 'VNPay') {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => VNPBookingCabinScreen(
              bookingCode: booking['_id'],
              email: emailToSend,
              yachtId: cabin.yachtId,
              cabinId: cabin.id!,
              name: cabin.name!,
              totalPrice: finalPrice,
            ),
          ),
        );
      } else if (selectedPaymentMethod == 'MoMo') {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => MoMoCabinPaymentScreen(
              bookingCode: booking['_id'],
              email: emailToSend,
              yachtId: cabin.yachtId,
              id: cabin.id!,
              name: cabin.name!,
              totalPrice: finalPrice,
            ),
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đặt phòng thành công!')),
        );
        Navigator.pop(context);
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
    final args = ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final Cabin? cabin = args?['cabin'] as Cabin?;
    final String? scheduleId = args?['scheduleId'] as String?;

    if (cabin == null || scheduleId == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Lỗi')),
        body: const Center(child: Text('Thông tin không hợp lệ')),
      );
    }

    final totalPrice = (cabin.price ?? 0) * _numberOfGuests;
    final discountedPrice = totalPrice * (1 - discountPercentage);

    return Scaffold(
      backgroundColor: backgroundColor,
      appBar: AppBar(
        title: const Text(
          'Đặt phòng',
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
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.hotel, color: accentColor, size: 24),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              cabin.name ?? 'Tên phòng',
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
                        'Giá: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(cabin.price)}/người',
                        style: const TextStyle(fontSize: 14, color: textColor),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Số khách: $_numberOfGuests',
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
                          style: const TextStyle(fontSize: 14, color: Colors.green),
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
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: DropdownButtonFormField<int>(
                    value: _numberOfGuests,
                    items: List.generate(cabin.capacity ?? 1, (index) => index + 1)
                        .map((e) => DropdownMenuItem(value: e, child: Text('$e người', style: const TextStyle(fontSize: 14))))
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
              _buildPromoSection(),
              const SizedBox(height: 16),
              _buildPaymentMethodSection(),
              const SizedBox(height: 16),
              _buildContactForm(),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isLoading ? null : () => _submitBooking(cabin, scheduleId, discountedPrice),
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
                          'XÁC NHẬN ĐẶT PHÒNG',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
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