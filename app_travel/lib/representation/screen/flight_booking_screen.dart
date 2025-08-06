import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/flight_booking_model.dart';
import 'package:travel_app/services/flight_booking_service.dart';
import 'package:intl/intl.dart';

class FlightBookingScreen extends StatefulWidget {
  static const routeName = '/my_flight_bookings';
  final String? token;

  const FlightBookingScreen({Key? key, required this.token}) : super(key: key);

  @override
  State<FlightBookingScreen> createState() => _FlightBookingScreenState();
}

class _FlightBookingScreenState extends State<FlightBookingScreen> {
  late Future<List<FlightBooking>> _flightBookingFuture;

  @override
  void initState() {
    super.initState();
    _flightBookingFuture = widget.token != null
        ? FlightBookingService().fetchUserFlightBookings(widget.token!)
        : Future.error("No token provided");
  }

  void _confirmCancel(FlightBooking booking) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text("Xác nhận huỷ"),
        content: const Text("Bạn có chắc muốn huỷ vé này không?"),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Không")),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Có")),
        ],
      ),
    );

    if (confirm == true && widget.token != null) {
      final success = await FlightBookingService().cancelFlightBooking(booking.id, widget.token!);
      if (success) {
        setState(() {
          _flightBookingFuture = FlightBookingService().fetchUserFlightBookings(widget.token!);
        });
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Đã huỷ thành công")));
      } else {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Huỷ thất bại")));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[100],
      appBar: AppBar(
        title: const Text("Vé Máy Bay"),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
      ),
      body: FutureBuilder<List<FlightBooking>>(
        future: _flightBookingFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(child: Text("Lỗi: ${snapshot.error}"));
          }

          final flightBookings = snapshot.data ?? [];

         
          flightBookings.sort((a, b) => b.bookingDate.compareTo(a.bookingDate));

          if (flightBookings.isEmpty) {
            return const Center(child: Text("Bạn chưa có vé máy bay nào."));
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: flightBookings.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final flightBooking = flightBookings[index];
              return _buildFlightBookingCard(flightBooking);
            },
          );
        },
      ),
    );
  }

  Widget _buildFlightBookingCard(FlightBooking booking) {
    final now = DateTime.now();
    final diffMinutes = now.difference(booking.bookingDate).inMinutes;
print("🕒 Booking ID: ${booking.id} | Booking Date: ${booking.bookingDate.toIso8601String()} | Now: ${now.toIso8601String()} | Diff Minutes: $diffMinutes");
  
    final canCancel = diffMinutes <= 5;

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
              "Mã Vé: ${booking.id}",
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Colors.deepPurple,
              ),
            ),
            const SizedBox(height: 8),
            _buildInfoRow("Hãng bay", booking.airline),
            _buildInfoRow("Số hiệu chuyến bay", booking.flightNumber),
            _buildInfoRow("Khởi hành", "${booking.departureAirport} - ${_formatDateTime(booking.departureTime)}"),
            _buildInfoRow("thời gian bay", "${booking.arrivalAirport} - ${_formatDateTime(booking.arrivalTime)}"),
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
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  icon: const Icon(Icons.cancel, color: Colors.red),
                  label: const Text("Huỷ", style: TextStyle(color: Colors.red)),
                  onPressed: () => _confirmCancel(booking),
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

  String _formatDateTime(DateTime dateTime) {
    return "${dateTime.day}/${dateTime.month}/${dateTime.year} ${dateTime.hour}:${dateTime.minute.toString().padLeft(2, '0')}";
  }

  String _translateStatus(String status) {
    switch (status) {
      case 'pending':
        return "Chờ duyệt";
      case 'confirmed':
        return "Đã xác nhận";
      case 'cancelled':
        return "Đã huỷ";
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange;
      case 'confirmed':
        return Colors.green;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}
