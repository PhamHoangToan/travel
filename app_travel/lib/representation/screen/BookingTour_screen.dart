import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/PaymentTour_screen.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';

import 'package:travel_app/services/tour_service.dart';

class BookingTourScreen extends StatefulWidget {
  static const String routeName = '/bookingTour';

  @override
  State<BookingTourScreen> createState() => _BookingTourScreenState();
}

class _BookingTourScreenState extends State<BookingTourScreen> {
  int adultCount = 1;
  int childCount = 0;
  int selectedDateIndex = 0;
  final List<String> dates = [
    '25 thg 6',
    '26 thg 6',
    '27 thg 6',
    '28 thg 6',
    '29 thg 6',
    '30 thg 6'
  ];
  final String selectedTime = '08:00';

late TourModel tour;
  late Map<String, dynamic> option;

@override
void didChangeDependencies() {
  super.didChangeDependencies();
  final args = ModalRoute.of(context)!.settings.arguments as Map<String, dynamic>;
  tour = args['tour'] as TourModel;      
  option = args['selectedOption'] as Map<String, dynamic>; 
}


  Future<void> _handleAddToCart() async {
  final prefs = await SharedPreferences.getInstance();
  final userId = prefs.getString('userId');
  final token = prefs.getString('token');

  if (userId == null || token == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
          content: Text('Vui lòng đăng nhập để sử dụng chức năng')),
    );
    Navigator.pushNamed(context, '/login_screen');
    return;
  }

  try {
    final selectedOptionId = option['_id'];
    final adult = adultCount;
    final child = childCount;

    final basePrice = (option['price'] as num).toInt();
    final totalQuantity = adult + child;
    final totalPrice = (adult * basePrice) + (child * (basePrice ~/ 2));

    
    print('🟡 Add to Cart Payload:');
    print('UserID: $userId');
    print('TourID: ${tour.id}');
    print('OptionID: $selectedOptionId');
    print('Quantity: $totalQuantity');
    print('AdultCount: $adult');
    print('ChildCount: $child');
    print('Price: $totalPrice');

    final success = await TourService.addToCart(
      userId: userId,
      tourId: tour.id,
      optionId: selectedOptionId,
      quantity: totalQuantity,
      token: token,
      adultCount: adult,
      childCount: child,
      price: totalPrice,
    );

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('✅ Đã thêm tour vào giỏ hàng')),
      );
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (context) => CartScreen(token: token),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('❌ Không thể thêm vào giỏ hàng')),
      );
    }
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Lỗi: ${e.toString()}')),
    );
  }
}

  @override
  Widget build(BuildContext context) {
    final formatter = NumberFormat.currency(locale: 'vi_VN', symbol: '₫');
    final totalPrice =
        (adultCount * option['price']) + (childCount * (option['price'] ~/ 2));
   final String imageUrl = (tour.image != null && tour.image!.startsWith('http'))
    ? tour.image!
    : '${Config.apiURLIMG}${tour.image ?? ''}';


    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Thông tin đặt tour',
          style: TextStyle(fontSize: 18),
        ),
        backgroundColor: Colors.lightBlue,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.shopping_cart),
            tooltip: 'Xem giỏ hàng',
            onPressed: () async {
              final prefs = await SharedPreferences.getInstance();
              final token = prefs.getString('token');

              if (token != null) {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => CartScreen(token: token),
                  ),
                );
              } else {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                      content: Text('Vui lòng đăng nhập để xem giỏ hàng')),
                );
                Navigator.pushNamed(context, '/login_screen');
              }
            },
          ),
        ],
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.only(bottom: 90),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Card(
                  elevation: 2,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: Image.network(imageUrl,
                              width: 90, height: 90, fit: BoxFit.cover),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            tour.tourName ?? '',
                            style: const TextStyle(
                                fontSize: 16, fontWeight: FontWeight.bold),
                          ),
                        )
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                const Text('Chọn ngày khởi hành',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                SizedBox(
                  height: 45,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: dates.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (context, index) => ChoiceChip(
                      label: Text(dates[index]),
                      selected: selectedDateIndex == index,
                      onSelected: (_) =>
                          setState(() => selectedDateIndex = index),
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                const Text('Thời gian khởi hành',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey.shade400),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child:
                      Text(selectedTime, style: const TextStyle(fontSize: 15)),
                ),
                const SizedBox(height: 24),
                const Divider(),
                const Text('Số lượng hành khách',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                buildQuantityRow(
                  label: 'Người lớn',
                  description: 'Trên 110 cm',
                  price: formatter.format(option['price']),
                  count: adultCount,
                  onDecrease: () => setState(
                      () => adultCount = (adultCount - 1).clamp(1, 10)),
                  onIncrease: () => setState(() => adultCount++),
                ),
                const SizedBox(height: 12),
                buildQuantityRow(
                  label: 'Trẻ em',
                  description: '90 - 110 cm',
                  price: formatter.format(option['price'] ~/ 2),
                  count: childCount,
                  onDecrease: () => setState(
                      () => childCount = (childCount - 1).clamp(0, 10)),
                  onIncrease: () => setState(() => childCount++),
                ),
                const Divider(height: 32),
                const Text('Chính sách đặt vé',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: const [
                    Chip(
                        label: Text('Không thể hoàn tiền'),
                        avatar: Icon(Icons.block, size: 20)),
                    Chip(
                        label: Text('Không thể đổi lịch'),
                        avatar: Icon(Icons.event_busy, size: 20)),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
      bottomNavigationBar: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: const BoxDecoration(
          color: Colors.white,
          boxShadow: [BoxShadow(color: Colors.black12, blurRadius: 4)],
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text.rich(
              TextSpan(
                children: [
                  TextSpan(
                      text: 'Tổng giá\n',
                      style: TextStyle(color: Colors.grey[700], fontSize: 13)),
                  TextSpan(
                    text: formatter.format(totalPrice),
                    style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Colors.deepOrange),
                  ),
                ],
              ),
            ),
            Row(
              children: [
                ElevatedButton.icon(
                  onPressed: _handleAddToCart,
                  icon: const Icon(Icons.add_shopping_cart),
                  label: const Text("Thêm giỏ"),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 20, vertical: 12),
                  ),
                ),
                const SizedBox(width: 10),
                ElevatedButton(
                  onPressed: () {
                    Navigator.pushNamed(
                      context,
                      PaymentTourScreen.routeName,
                      arguments: {
                        'tour': tour,
                        'option': option,
                        'adultCount': adultCount,
                        'childCount': childCount,
                      },
                    );
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.lightBlue,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 20, vertical: 12),
                  ),
                  child: const Text('Đặt ngay', style: TextStyle(fontSize: 16)),
                ),
              ],
            )
          ],
        ),
      ),
    );
  }

  Widget buildQuantityRow({
    required String label,
    required String description,
    required String price,
    required int count,
    required VoidCallback onDecrease,
    required VoidCallback onIncrease,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontWeight: FontWeight.bold)),
        Row(
          children: [
            Text(price,
                style: const TextStyle(
                    color: Colors.deepOrange,
                    fontSize: 16,
                    fontWeight: FontWeight.bold)),
            const SizedBox(width: 8),
            Text(description),
            const Spacer(),
            IconButton(
                icon: const Icon(Icons.remove_circle_outline),
                onPressed: onDecrease),
            Text(count.toString(), style: const TextStyle(fontSize: 16)),
            IconButton(
                icon: const Icon(Icons.add_circle_outline),
                onPressed: onIncrease),
          ],
        ),
      ],
    );
  }
}
