class CarBooking {
  final String id;
  final String carId;
  final String? tenXe;
  final String? hinhAnh;
  final int? soChoNgoi;
  final String userId;

  final String? pickupLocation;
  final String? dropoffLocation;
  final DateTime? pickupDate;
  final DateTime? dropoffDate;

  final int? numberOfGuests;
  final double totalPrice;
  final double originalPrice;
  final double discountPercentage;

  final DateTime bookingDate;
  final String status;
  final String paymentStatus;
  final String? specialRequest;
  final String? promoCode;
  final String? paymentMethod;

  CarBooking({
    required this.id,
    required this.carId,
    this.tenXe,
    this.hinhAnh,
    this.soChoNgoi,
    required this.userId,
    this.pickupLocation,
    this.dropoffLocation,
    this.pickupDate,
    this.dropoffDate,
    this.numberOfGuests,
    required this.totalPrice,
    required this.originalPrice,
    required this.discountPercentage,
    required this.bookingDate,
    required this.status,
    required this.paymentStatus,
    this.specialRequest,
    this.promoCode,
    this.paymentMethod,
  });

  factory CarBooking.fromJson(Map<String, dynamic> json) {
    final car = json['carId'];
    final user = json['userId'];

    return CarBooking(
      id: json['_id']?.toString() ?? '',
      carId: car is Map ? car['_id']?.toString() ?? '' : car?.toString() ?? '',
      tenXe: car is Map ? car['tenXe']?.toString() : null,
      hinhAnh: car is Map ? car['hinhAnh']?.toString() : null,
      soChoNgoi: car is Map ? (car['soChoNgoi'] as int?) : null,
      userId: user is Map ? user['_id']?.toString() ?? '' : user?.toString() ?? '',
      pickupLocation: json['pickupLocation'],
      dropoffLocation: json['dropoffLocation'],
      pickupDate: json['pickupDate'] != null ? DateTime.tryParse(json['pickupDate']) : null,
      dropoffDate: json['dropoffDate'] != null ? DateTime.tryParse(json['dropoffDate']) : null,
      numberOfGuests: json['numberOfGuests'],
      totalPrice: (json['totalPrice'] as num?)?.toDouble() ?? 0.0,
      originalPrice: (json['originalPrice'] as num?)?.toDouble() ?? 0.0,
      discountPercentage: (json['discountPercentage'] as num?)?.toDouble() ?? 0.0,
      bookingDate: DateTime.tryParse(json['bookingDate'] ?? '') ?? DateTime.now(),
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
      'carId': carId,
      'userId': userId,
      'pickupLocation': pickupLocation,
      'dropoffLocation': dropoffLocation,
      'pickupDate': pickupDate?.toIso8601String(),
      'dropoffDate': dropoffDate?.toIso8601String(),
      'numberOfGuests': numberOfGuests,
      'totalPrice': totalPrice,
      'originalPrice': originalPrice,
      'discountPercentage': discountPercentage,
      'bookingDate': bookingDate.toIso8601String(),
      'status': status,
      'paymentStatus': paymentStatus,
      'specialRequest': specialRequest,
      'promoCode': promoCode,
      'paymentMethod': paymentMethod,
    };
  }
}
