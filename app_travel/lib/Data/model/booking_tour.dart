class TourBooking {
  final String id;
  final String tourId;
  final String? tourName; // nếu populate thì có
  final String optionId;
  final String? optionTitle;
  final double? optionPrice;
  final String userId;
  final int adultCount;
  final int childCount;
  final double totalAmount;
  final String paymentMethod; // enum: MoMo, ZaloPay, VNPay, Tiền mặt
  final String status;        // enum: Đã thanh toán, Chờ xử lý, Đã từ chối
  final DateTime createdAt;

  TourBooking({
    required this.id,
    required this.tourId,
    this.tourName,
    required this.optionId,
    this.optionTitle,
    this.optionPrice,
    required this.userId,
    required this.adultCount,
    required this.childCount,
    required this.totalAmount,
    required this.paymentMethod,
    required this.status,
    required this.createdAt,
  });

  factory TourBooking.fromJson(Map<String, dynamic> json) {
    final tour = json['tourId'];
    final option = json['optionId'];
    final user = json['userId'];

    return TourBooking(
      id: json['_id']?.toString() ?? '',
      tourId: tour is Map ? tour['_id']?.toString() ?? '' : tour?.toString() ?? '',
      tourName: tour is Map ? tour['tourName']?.toString() : null,
      optionId: option is Map ? option['_id']?.toString() ?? '' : option?.toString() ?? '',
      optionTitle: option is Map ? option['title']?.toString() : null,
      optionPrice: option is Map && option['price'] != null
          ? (option['price'] as num).toDouble()
          : null,
      userId: user is Map ? user['_id']?.toString() ?? '' : user?.toString() ?? '',
      adultCount: json['adultCount'] ?? 0,
      childCount: json['childCount'] ?? 0,
      totalAmount: (json['totalAmount'] as num?)?.toDouble() ?? 0.0,
      paymentMethod: json['paymentMethod'] ?? 'Không rõ',
      status: json['status'] ?? 'Chờ xử lý',
      createdAt: DateTime.tryParse(json['createdAt'] ?? '') ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'tourId': tourId,
      'optionId': optionId,
      'userId': userId,
      'adultCount': adultCount,
      'childCount': childCount,
      'totalAmount': totalAmount,
      'paymentMethod': paymentMethod,
      'status': status,
      'createdAt': createdAt.toIso8601String(),
    };
  }
}
