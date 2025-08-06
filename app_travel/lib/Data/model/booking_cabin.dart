import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/scheduleInfo_model.dart';

class BookingCabin {
  final String id;
  final String userId;
  final Cabin? cabin;
  final ScheduleInfo? schedule;
  final int numberOfGuests;
  final double totalPrice;
  final double originalPrice;
  final double discountPercentage;
  final DateTime bookingDate;
  final DateTime createdAt; // ✅ Thêm dòng này
  final String status;
  final String paymentStatus;
  final String? specialRequest;
  final String? promoCode;
  final String? paymentMethod;

  BookingCabin({
    required this.id,
    required this.userId,
    this.cabin,
    this.schedule,
    required this.numberOfGuests,
    required this.totalPrice,
    required this.originalPrice,
    required this.discountPercentage,
    required this.bookingDate,
    required this.createdAt, // ✅ Thêm dòng này
    required this.status,
    required this.paymentStatus,
    this.specialRequest,
    this.promoCode,
    this.paymentMethod,
  });

  factory BookingCabin.fromJson(Map<String, dynamic> json) {
    return BookingCabin(
      id: json['_id'] ?? '',
      userId: json['userId'] ?? '',
      cabin: json['cabinId'] is Map ? Cabin.fromJson(json['cabinId']) : null,
      schedule: json['scheduleId'] is Map ? ScheduleInfo.fromJson(json['scheduleId']) : null,
      numberOfGuests: (json['numberOfGuests'] ?? 0) as int,
      totalPrice: (json['totalPrice'] as num?)?.toDouble() ?? 0.0,
      originalPrice: (json['originalPrice'] as num?)?.toDouble() ?? 0.0,
      discountPercentage: (json['discountPercentage'] as num?)?.toDouble() ?? 0.0,
      bookingDate: DateTime.tryParse(json['bookingDate'] ?? '') ?? DateTime.now(),
      createdAt: DateTime.tryParse(json['createdAt'] ?? '') ?? DateTime.now(), // ✅
      status: json['status'] ?? 'Pending',
      paymentStatus: json['paymentStatus'] ?? 'Unpaid',
      specialRequest: json['specialRequest'],
      promoCode: json['promoCode'],
      paymentMethod: json['paymentMethod'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'userId': userId,
      'cabinId': cabin?.toJson(),
      'scheduleId': schedule?.toJson(),
      'numberOfGuests': numberOfGuests,
      'totalPrice': totalPrice,
      'originalPrice': originalPrice,
      'discountPercentage': discountPercentage,
      'bookingDate': bookingDate.toIso8601String(),
      'createdAt': createdAt.toIso8601String(), // ✅
      'status': status,
      'paymentStatus': paymentStatus,
      'specialRequest': specialRequest,
      'promoCode': promoCode,
      'paymentMethod': paymentMethod,
    };
  }
}
