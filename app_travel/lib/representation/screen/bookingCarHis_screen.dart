import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/car_booking.dart';
import 'package:travel_app/services/car_service.dart';

class BookingCarHisScreen extends StatefulWidget {
  static const routeName = '/my_car_bookings';
  final String? token;

  const BookingCarHisScreen({Key? key, this.token}) : super(key: key);

  @override
  State<BookingCarHisScreen> createState() => _BookingCarHisScreenState();
}

class _BookingCarHisScreenState extends State<BookingCarHisScreen> {
  late Future<List<CarBooking>> _carBookingFuture;
  int _selectedIndex = 2;

  @override
  void initState() {
    super.initState();
    _initializeBookingCarFuture();
  }
  Future<void> _cancelCarBooking(String bookingId) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text("Xác nhận hủy"),
      content: const Text("Bạn có chắc chắn muốn hủy đơn đặt xe này?"),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text("Không"),
        ),
        TextButton(
          onPressed: () => Navigator.of(context).pop(true),
          child: const Text("Có"),
        ),
      ],
    ),
  );

  if (confirmed != true) return;

  try {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('token');
    if (token == null) throw "Bạn chưa đăng nhập";

    final success = await CarService.cancelCarBooking(bookingId, token);
    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Đã hủy đơn đặt xe thành công")),
      );
      _initializeBookingCarFuture();
      setState(() {});
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Hủy đơn thất bại")),
      );
    }
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text("Lỗi: $e")),
    );
  }
}


  Future<void> _initializeBookingCarFuture() async {
    String? token = widget.token;
    if (token == null) {
      final prefs = await SharedPreferences.getInstance();
      token = prefs.getString('token');
    }

    if (token == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        Navigator.pushReplacementNamed(context, '/login_screen');
      });
      _carBookingFuture = Future.error("No token provided");
    } else {
      _carBookingFuture = CarService.fetchUserCarBookings(token);
    }
  }

  void _onItemTapped(int index) async {
    if (index == _selectedIndex) return;

    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('token');

    switch (index) {
      case 0:
        Navigator.pushReplacementNamed(context, '/home_screen');
        break;
      case 1:
        Navigator.pushNamed(context, '/explore_screen');
        break;
      case 2:
        break;
      case 3:
        if (token != null) {
          Navigator.pushNamed(context, '/favorite_rooms_screen', arguments: token);
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Bạn cần đăng nhập để xem yêu thích')),
          );
        }
        break;
      case 4:
        Navigator.pushNamed(context, '/account_screen');
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Đặt Xe"),
        backgroundColor: Colors.teal,
      ),
      backgroundColor: Colors.grey[100],
      body: FutureBuilder<List<CarBooking>>(
        future: _carBookingFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(child: Text("Lỗi: ${snapshot.error}"));
          }

          final bookings = snapshot.data ?? [];

          if (bookings.isEmpty) {
            return const Center(child: Text("Bạn chưa đặt xe nào."));
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: bookings.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final booking = bookings[index];
              return _buildCarCard(booking);
            },
          );
        },
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: Colors.teal,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'Trang chủ'),
          BottomNavigationBarItem(icon: Icon(Icons.explore), label: 'Khám phá'),
          BottomNavigationBarItem(icon: Icon(Icons.directions_car), label: 'Đặt xe'),
          BottomNavigationBarItem(icon: Icon(Icons.favorite), label: 'Yêu thích'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Tài khoản'),
        ],
      ),
    );
  }

  Widget _buildCarCard(CarBooking booking) {
    return Card(
      color: Colors.white,
      elevation: 5,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              booking.tenXe ?? 'Xe không rõ',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.teal),
            ),
            const SizedBox(height: 8),
            if (booking.pickupLocation != null)
              _buildInfoRow("Điểm đón", booking.pickupLocation!),
            if (booking.dropoffLocation != null)
              _buildInfoRow("Điểm trả", booking.dropoffLocation!),
            if (booking.pickupDate != null)
              _buildInfoRow("Ngày nhận xe", _formatDate(booking.pickupDate!)),
            if (booking.dropoffDate != null)
              _buildInfoRow("Ngày trả xe", _formatDate(booking.dropoffDate!)),
            _buildInfoRow("Số khách", booking.numberOfGuests?.toString() ?? 'N/A'),
            _buildInfoRow("Thanh toán", booking.paymentMethod ?? 'Chưa chọn'),
            _buildStatusRow("Trạng thái", booking.status),
            _buildStatusRow("Thanh toán", booking.paymentStatus),
           const SizedBox(height: 12),
Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  children: [
    Text(
      "${booking.totalPrice.toStringAsFixed(0)} VND",
      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.green),
    ),
    if (booking.status == 'Pending' &&
        DateTime.now().difference(booking.bookingDate).inMinutes < 5)
      TextButton.icon(
        onPressed: () => _cancelCarBooking(booking.id),
        icon: const Icon(Icons.cancel, color: Colors.red),
        label: const Text("Hủy", style: TextStyle(color: Colors.red)),
      ),
  ],
),

          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String title, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Text("$title: ", style: const TextStyle(fontWeight: FontWeight.w600)),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }

  Widget _buildStatusRow(String title, String status) {
    final color = _statusColor(status);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Text("$title: ", style: const TextStyle(fontWeight: FontWeight.w600)),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: color.withOpacity(0.15),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(status, style: TextStyle(color: color, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  String _formatDate(DateTime date) {
    return "${date.day}/${date.month}/${date.year}";
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'Confirmed':
      case 'Paid':
        return Colors.green;
      case 'Pending':
      case 'Unpaid':
        return Colors.orange;
      case 'Cancelled':
      case 'Refunded':
        return Colors.red;
      case 'Completed':
        return Colors.blue;
      default:
        return Colors.grey;
    }
  }
}
