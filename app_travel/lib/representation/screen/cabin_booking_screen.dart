import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/booking_cabin.dart';
import 'package:travel_app/services/bookingCabin_sevice.dart';

// ... import giữ nguyên

class BookingCabinHisScreen extends StatefulWidget {
  static const routeName = '/my_cabin_bookings';
  final String? token;

  const BookingCabinHisScreen({Key? key, this.token}) : super(key: key);

  @override
  State<BookingCabinHisScreen> createState() => _BookingCabinHisScreenState();
}

class _BookingCabinHisScreenState extends State<BookingCabinHisScreen> {
  late Future<List<BookingCabin>> _bookingCabinFuture;
  int _selectedIndex = 2;

  @override
  void initState() {
    super.initState();
    _initializeBookingCabinFuture();
  }

  Future<void> _initializeBookingCabinFuture() async {
    String? token = widget.token;
    if (token == null) {
      final prefs = await SharedPreferences.getInstance();
      token = prefs.getString('token');
    }

    if (token == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        Navigator.pushReplacementNamed(context, '/login_screen');
      });
      _bookingCabinFuture = Future.error("No token provided");
    } else {
      _bookingCabinFuture = BookingCabinService().fetchUserCabinBookings(token);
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
      appBar: AppBar(title: const Text("Vé Du Thuyền"), backgroundColor: Colors.blue),
      backgroundColor: Colors.grey[100],
      body: FutureBuilder<List<BookingCabin>>(
        future: _bookingCabinFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(child: Text("Lỗi: ${snapshot.error}"));
          }

          final bookings = snapshot.data ?? [];
          if (bookings.isEmpty) {
            return const Center(child: Text("Bạn chưa có vé du thuyền nào."));
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: bookings.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final booking = bookings[index];
              return _buildCabinCard(booking);
            },
          );
        },
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: Colors.blue,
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

  Widget _buildCabinCard(BookingCabin booking) {
    final now = DateTime.now();
    final diff = now.difference(booking.createdAt).inMinutes;
    final canCancel = booking.status == 'Pending' && diff <= 5;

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
              booking.schedule?.title ?? 'Chuyến du thuyền',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.blue),
            ),
            const SizedBox(height: 8),
            _buildInfoRow("Cabin", booking.cabin?.name ?? "Không rõ"),
            _buildInfoRow("Ngày khởi hành", _formatDate(booking.schedule?.startDate)),
            _buildInfoRow("Cảng đi", booking.schedule?.departurePort ?? "N/A"),
            _buildInfoRow("Cảng đến", booking.schedule?.destinationPort ?? "N/A"),
            _buildInfoRow("Số khách", booking.numberOfGuests.toString()),
            _buildInfoRow("Thanh toán", booking.paymentMethod ?? "Chưa chọn"),
            _buildStatusRow("Trạng thái", booking.status),
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.bottomRight,
              child: Text(
                "${booking.totalPrice.toStringAsFixed(0)} VND",
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.green),
              ),
            ),
            if (canCancel)
              Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  icon: const Icon(Icons.cancel, color: Colors.red),
                  label: const Text("Huỷ", style: TextStyle(color: Colors.red)),
                  onPressed: () async {
                    final prefs = await SharedPreferences.getInstance();
                    final token = prefs.getString('token');

                    final confirm = await showDialog<bool>(
                      context: context,
                      builder: (ctx) => AlertDialog(
                        title: const Text("Xác nhận"),
                        content: const Text("Bạn có chắc muốn huỷ đơn cabin này không?"),
                        actions: [
                          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Không")),
                          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Có")),
                        ],
                      ),
                    );

                    if (confirm == true && token != null) {
                      final success = await BookingCabinService().cancelCabinBooking(booking.id, token);
                      if (success) {
                        setState(() {
                          _bookingCabinFuture = BookingCabinService().fetchUserCabinBookings(token);
                        });
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Đã huỷ thành công")));
                      } else {
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Huỷ thất bại")));
                      }
                    }
                  },
                ),
              )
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

  String _formatDate(DateTime? date) {
    if (date == null) return "N/A";
    return "${date.day}/${date.month}/${date.year}";
  }

  String _translateStatus(String status) {
    switch (status) {
      case 'Pending':
        return "Chờ xác nhận";
      case 'Confirmed':
        return "Đã xác nhận";
      case 'Cancelled':
        return "Đã huỷ";
      case 'Completed':
        return "Hoàn tất";
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'Pending':
        return Colors.orange;
      case 'Confirmed':
        return Colors.green;
      case 'Cancelled':
        return Colors.red;
      case 'Completed':
        return Colors.blueGrey;
      default:
        return Colors.grey;
    }
  }
}
