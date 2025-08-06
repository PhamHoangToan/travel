class CarItem {
  final String id;
  final String title;
  final String imagePath;
  final int seats;
  final int bags;
  final double price;
  final String type;
  final String provider;
  final String pickupLocation;
  final String dropoffLocation; // ✅ mới thêm
  final int durationHours;
  final bool withDriver;
  final String startDate;
  final String endDate;
  final int numberOfGuests; // ✅ mới thêm

  CarItem({
    required this.id,
    required this.title,
    required this.imagePath,
    required this.seats,
    required this.bags,
    required this.price,
    required this.type,
    required this.provider,
    required this.pickupLocation,
    required this.dropoffLocation,
    required this.durationHours,
    required this.withDriver,
    required this.startDate,
    required this.endDate,
    required this.numberOfGuests,
  });

  factory CarItem.fromJson(Map<String, dynamic> json) {
    return CarItem(
      id: json['_id'] ?? '',
      title: json['tenXe'] ?? '',
      imagePath: json['hinhAnh'] ?? '',
      seats: json['soChoNgoi'] ?? 0,
      bags: json['hanhLy'] ?? 0,
      price: (json['giaTheoNgay'] as num?)?.toDouble() ?? 0.0,
      type: json['loaiXe'] ?? '',
      provider: json['nhaCungCap'] ?? '',
      pickupLocation: json['diaDiemDon'] ?? '',
      dropoffLocation: json['diaDiemTra'] ?? '', // tên trường bạn tùy chỉnh theo backend
      durationHours: json['thoiLuongGio'] ?? 0,
      withDriver: json['coTaiXe'] ?? false,
      startDate: json['ngayBatDau'] ?? '',
      endDate: json['ngayKetThuc'] ?? '',
      numberOfGuests: json['soKhach'] ?? 1,
    );
  }

  factory CarItem.empty() {
    return CarItem(
      id: '',
      title: '',
      imagePath: '',
      seats: 0,
      bags: 0,
      price: 0.0,
      type: '',
      provider: '',
      pickupLocation: '',
      dropoffLocation: '',
      durationHours: 0,
      withDriver: false,
      startDate: '',
      endDate: '',
      numberOfGuests: 1,
    );
  }
}
