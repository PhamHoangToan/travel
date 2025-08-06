class Booking {
  final String idDdp;
  final String roomType;
  final int numberOfRooms;
  final DateTime startDate;
  final DateTime endDate;
  final double totalPrice;
  final String paymentMethod;
  final String status;
  final DateTime createdAt; // ✅ Thêm dòng này

  Booking({
    required this.idDdp,
    required this.roomType,
    required this.numberOfRooms,
    required this.startDate,
    required this.endDate,
    required this.totalPrice,
    required this.paymentMethod,
    required this.status,
    required this.createdAt, // ✅
  });

  factory Booking.fromJson(Map<String, dynamic> json) {
    return Booking(
      idDdp: json['IdDdp'] ?? '', 
      roomType: json['roomType'] ?? '',
      numberOfRooms: json['numberOfRooms'] ?? 0,
      startDate: DateTime.parse(json['startDate']),
      endDate: DateTime.parse(json['endDate']),
      totalPrice: (json['totalPrice'] ?? 0).toDouble(),
      paymentMethod: json['paymentMethod'] ?? '',
      status: json['status'] ?? '',
      createdAt: DateTime.parse(json['createdAt']), 
    );
  }
}
