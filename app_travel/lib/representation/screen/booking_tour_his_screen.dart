import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/booking_tour.dart';
import 'package:travel_app/services/tour_service.dart';

class BookingTourHisScreen extends StatefulWidget {
  static const routeName = '/my_tour_bookings';
  final String? token;

  const BookingTourHisScreen({Key? key, this.token}) : super(key: key);

  @override
  State<BookingTourHisScreen> createState() => _BookingTourHisScreenState();
}

class _BookingTourHisScreenState extends State<BookingTourHisScreen> {
  late Future<List<TourBooking>> _bookingTourFuture;
  int _selectedIndex = 2;

  @override
  void initState() {
    super.initState();
    _initializeBookingTourFuture();
  }

  Future<void> _cancelTourBooking(String tourBookingId) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text("Xác nhận hủy"),
      content: const Text("Bạn có chắc chắn muốn hủy tour này?"),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context, false), child: const Text("Không")),
        TextButton(onPressed: () => Navigator.pop(context, true), child: const Text("Có")),
      ],
    ),
  );

  if (confirmed != true) return;

  try {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('token');
    if (token == null) throw "Chưa đăng nhập";

    final success = await TourService().cancelTourBooking(tourBookingId, token);
    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Đã hủy tour thành công")),
      );
      _initializeBookingTourFuture();
      setState(() {});
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Hủy tour thất bại")),
      );
    }
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text("Lỗi: $e")),
    );
  }
}


  Future<void> _initializeBookingTourFuture() async {
    String? token = widget.token;
    if (token == null) {
      final prefs = await SharedPreferences.getInstance();
      token = prefs.getString('token');
    }

    if (token == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        Navigator.pushReplacementNamed(context, '/login_screen');
      });
      _bookingTourFuture = Future.error("No token provided");
    } else {
      _bookingTourFuture = TourService().fetchUserTourBookings(token);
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
        title: const Text("Vé Tour"),
        backgroundColor: Colors.teal,
      ),
      backgroundColor: Colors.grey[100],
      body: FutureBuilder<List<TourBooking>>(
        future: _bookingTourFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(child: Text("Lỗi: ${snapshot.error}"));
          }

          final bookings = snapshot.data ?? [];

          if (bookings.isEmpty) {
            return const Center(child: Text("Bạn chưa đặt tour nào."));
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: bookings.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final booking = bookings[index];
              return _buildTourCard(booking);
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
          BottomNavigationBarItem(icon: Icon(Icons.book_online), label: 'Đơn đặt'),
          BottomNavigationBarItem(icon: Icon(Icons.favorite), label: 'Yêu thích'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Tài khoản'),
        ],
      ),
    );
  }

  Widget _buildTourCard(TourBooking booking) {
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
              booking.tourName ?? 'Tour không rõ',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.teal),
            ),
            const SizedBox(height: 8),
            if (booking.optionTitle != null)
              _buildInfoRow("Gói chọn", booking.optionTitle!),
            if (booking.optionPrice != null)
              _buildInfoRow("Giá gói", "${booking.optionPrice!.toStringAsFixed(0)} VND"),
            _buildInfoRow("Số người lớn", booking.adultCount.toString()),
            _buildInfoRow("Số trẻ em", booking.childCount.toString()),
            _buildInfoRow("Thanh toán", booking.paymentMethod),
            _buildStatusRow("Trạng thái", booking.status),
            _buildInfoRow("Ngày đặt", _formatDate(booking.createdAt)),
           const SizedBox(height: 12),
Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  children: [
    Text(
      "${booking.totalAmount.toStringAsFixed(0)} VND",
      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.green),
    ),
    if (booking.status == 'Chờ xử lý' &&
        DateTime.now().difference(booking.createdAt).inMinutes < 5)
      TextButton.icon(
        onPressed: () => _cancelTourBooking(booking.id),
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
    final label = _translateStatus(status);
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
            child: Text(label, style: TextStyle(color: color, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  String _formatDate(DateTime date) {
    return "${date.day}/${date.month}/${date.year}";
  }

  String _translateStatus(String status) {
    switch (status) {
      case 'Đã thanh toán':
        return 'Đã thanh toán';
      case 'Chờ xử lý':
        return 'Chờ xử lý';
      case 'Đã từ chối':
        return 'Đã từ chối';
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'Đã thanh toán':
        return Colors.green;
      case 'Chờ xử lý':
        return Colors.orange;
      case 'Đã từ chối':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}
