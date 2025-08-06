import 'package:intl/intl.dart';

class FlightBooking {
  final String id;
  final String flightNumber;
  final String airline;
  final DateTime departureTime;
  final DateTime arrivalTime;
  final String departureAirport;
  final String arrivalAirport;
  final double totalPrice;
  final String status;
  final String tenKhachHang;
  final String soGhe;
  final DateTime bookingDate; // ✅ Thêm bookingDate

  FlightBooking({
    required this.id,
    required this.flightNumber,
    required this.airline,
    required this.departureTime,
    required this.arrivalTime,
    required this.departureAirport,
    required this.arrivalAirport,
    required this.totalPrice,
    required this.status,
    required this.tenKhachHang,
    required this.soGhe,
    required this.bookingDate, // ✅
  });

  factory FlightBooking.fromJson(Map<String, dynamic> json) {
    DateTime parseDate(String? dateStr, {required DateTime fallback}) {
      if (dateStr == null || dateStr == 'N/A' || dateStr.isEmpty) {
        return fallback;
      }
      try {
        return DateTime.parse(dateStr);
      } catch (e) {
        return fallback;
      }
    }

    return FlightBooking(
      id: json['_id']?.toString() ?? '',
      flightNumber: json['flightNumber'] as String? ?? 'Unknown',
      airline: json['airline'] as String? ?? 'Unknown',
      departureTime: parseDate(json['departureTime'] as String?, fallback: DateTime.now()),
      arrivalTime: parseDate(json['arrivalTime'] as String?, fallback: DateTime.now()),
      departureAirport: json['departureAirport'] as String? ?? 'Unknown',
      arrivalAirport: json['arrivalAirport'] as String? ?? 'Unknown',
      totalPrice: (json['totalPrice'] as num?)?.toDouble() ?? 0.0,
      status: json['status'] as String? ?? 'unknown',
      tenKhachHang: json['tenKhachHang'] as String? ?? 'Không rõ',
      soGhe: json['soGhe'] as String? ?? 'Chưa chọn',
      bookingDate: parseDate(json['bookingDate'] as String?, fallback: DateTime.now()), // ✅
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'flightNumber': flightNumber,
      'airline': airline,
      'departureTime': departureTime.toIso8601String(),
      'arrivalTime': arrivalTime.toIso8601String(),
      'departureAirport': departureAirport,
      'arrivalAirport': arrivalAirport,
      'totalPrice': totalPrice,
      'status': status,
      'tenKhachHang': tenKhachHang,
      'soGhe': soGhe,
      'bookingDate': bookingDate.toIso8601String(), // ✅
    };
  }
}
