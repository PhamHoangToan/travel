import 'package:flutter/material.dart';
import 'package:travel_app/representation/screen/flight_booking_screen.dart';
import 'package:travel_app/services/booking_sevice.dart';
import '../../Data/model/booking_model.dart';
import 'package:shared_preferences/shared_preferences.dart';

class BookingScreen extends StatefulWidget {
  static const routeName = '/my_bookings';
  final String? token;

  const BookingScreen({Key? key, this.token}) : super(key: key);

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  late Future<List<Booking>> _bookingFuture;
  int _selectedIndex = 2;

  @override
  void initState() {
    super.initState();
    _initializeBookingFuture();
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
      // Đang ở đơn đặt phòng
      break;
    case 3: 
      Navigator.pushNamed(context, '/account_screen');
      break;
  }
}
Future<void> _cancelBooking(String bookingId) async {
  // Xác nhận người dùng có chắc chắn hủy
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text("Xác nhận hủy"),
      content: const Text("Bạn có chắc chắn muốn hủy đơn đặt phòng này?"),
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
    // Lấy token từ widget hoặc SharedPreferences
    final prefs = await SharedPreferences.getInstance();
    final token = widget.token ?? prefs.getString('token');

    if (token == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Bạn cần đăng nhập để hủy đơn")),
      );
      return;
    }

    // Gọi API hủy đơn
    final success = await BookingService().cancelBooking(bookingId, token);

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Hủy đơn thành công")),
      );
      _initializeBookingFuture();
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

  Future<void> _initializeBookingFuture() async {
    String? token = widget.token;
    if (token == null) {
      final prefs = await SharedPreferences.getInstance();
      token = prefs.getString('token');
    }
    if (token == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        Navigator.pushReplacementNamed(context, '/login_screen');
      });
      _bookingFuture = Future.error("No token provided");
    } else {
      _bookingFuture = BookingService().fetchUserBookings(token);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[100],
      appBar: AppBar(
        title: const Text("Đơn Đặt Phòng"),
        backgroundColor: Colors.blue,
      ),
      body: FutureBuilder<List<Booking>>(
        future: _bookingFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(child: Text("Lỗi: ${snapshot.error}"));
          }

          final bookings = snapshot.data ?? [];

          if (bookings.isEmpty) {
            return const Center(child: Text("Bạn chưa có đơn đặt phòng nào."));
          }

          return Column(
  children: [
    const SizedBox(height: 16),
    Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.deepPurple,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.flight_takeoff),
              label: const Text("Vé máy bay"),
              onPressed: () async {
                String? token = widget.token;
                if (token == null) {
                  final prefs = await SharedPreferences.getInstance();
                  token = prefs.getString('token');
                }
                if (token == null) {
                  Navigator.pushReplacementNamed(context, '/login_screen');
                } else {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => FlightBookingScreen(token: token),
                    ),
                  );
                }
              },
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.teal,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.directions_boat),
              label: const Text("Du thuyền"),
              onPressed: () async {
                String? token = widget.token;
                if (token == null) {
                  final prefs = await SharedPreferences.getInstance();
                  token = prefs.getString('token');
                }
                if (token == null) {
                  Navigator.pushReplacementNamed(context, '/login_screen');
                } else {
                  Navigator.pushNamed(context, '/my_cabin_bookings', arguments: token);
                }
              },
            ),
          ),
        ],
      ),
    ),
    const SizedBox(height: 8),
    Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.orange,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.directions_car),
              label: const Text("Đặt xe"),
              onPressed: () async {
                String? token = widget.token;
                if (token == null) {
                  final prefs = await SharedPreferences.getInstance();
                  token = prefs.getString('token');
                }
                if (token == null) {
                  Navigator.pushReplacementNamed(context, '/login_screen');
                } else {
                  Navigator.pushNamed(context, '/my_car_bookings', arguments: token);
                }
              },
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blueGrey,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.tour),
              label: const Text("Tour đã đặt"),
              onPressed: () async {
                String? token = widget.token;
                if (token == null) {
                  final prefs = await SharedPreferences.getInstance();
                  token = prefs.getString('token');
                }
                if (token == null) {
                  Navigator.pushReplacementNamed(context, '/login_screen');
                } else {
                  Navigator.pushNamed(context, '/my_tour_bookings', arguments: token);
                }
              },
            ),
          ),
        ],
      ),
    ),
    const SizedBox(height: 16),
    Expanded(
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: bookings.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final booking = bookings[index];
          return _buildBookingCard(booking);
        },
      ),
    ),
  ],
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
          BottomNavigationBarItem(
              icon: Icon(Icons.book_online), label: 'Đơn đặt'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Tài khoản'),
        ],
      ),
    );
  }

  Widget _buildBookingCard(Booking booking) {
  final canCancel = booking.status == 'pending' &&
      DateTime.now().difference(booking.createdAt).inMinutes < 5;

  return Card(
    color: Colors.white,
    elevation: 6,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(16),
    ),
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            "Mã Đặt Phòng: ${booking.idDdp}",
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: Colors.deepPurple,
            ),
          ),
          const SizedBox(height: 8),
          _buildInfoRow("Loại phòng", booking.roomType),
          _buildInfoRow("Số lượng phòng", "${booking.numberOfRooms}"),
          _buildInfoRow("Từ", _formatDate(booking.startDate)),
          _buildInfoRow("Đến", _formatDate(booking.endDate)),
          _buildInfoRow("Thanh toán", booking.paymentMethod),
          _buildStatusRow("Trạng thái", booking.status),
          const SizedBox(height: 12),

          Align(
            alignment: Alignment.bottomRight,
            child: Text(
              "${booking.totalPrice.toStringAsFixed(0)} VND",
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 18,
                color: Colors.green,
              ),
            ),
          ),

          if (canCancel)
            Align(
              alignment: Alignment.bottomRight,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.red,
                  foregroundColor: Colors.white,
                ),
                icon: const Icon(Icons.cancel),
                label: const Text("Hủy đơn"),
                onPressed: () => _cancelBooking(booking.idDdp),
              ),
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
          Text(
            "$title: ",
            style: const TextStyle(fontWeight: FontWeight.w600),
          ),
          Expanded(
            child: Text(value),
          ),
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
            child: Text(
              label,
              style: TextStyle(color: color, fontWeight: FontWeight.bold),
            ),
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
      case 'pending':
        return "Chờ duyệt";
      case 'approved':
        return "Đã duyệt";
      case 'rejected':
        return "Từ chối";
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange;
      case 'approved':
        return Colors.green;
      case 'rejected':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}
