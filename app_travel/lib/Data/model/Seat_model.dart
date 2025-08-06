class Seat {
  String seatNumber;
  bool isAvailable;
  String seatClass;
  int price;
  String seatImage;

  Seat({
    required this.seatNumber,
    required this.isAvailable,
    required this.seatClass,
    required this.price,
    required this.seatImage,
  });

  factory Seat.fromDatabase(Map<String, dynamic> data) {
    return Seat(
      seatNumber: data['seatNumber'] ?? '',
      isAvailable: data['isAvailable'] ?? false,
      seatClass: data['seatClass'] ?? 'Economy',
      price: data['price'] ?? 0,
      seatImage: data['seatImage'] ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'seatNumber': seatNumber,
      'isAvailable': isAvailable,
      'seatClass': seatClass,
      'price': price,
      'seatImage': seatImage,
    };
  }
}
