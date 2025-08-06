class HotelServiceModel {
  final String id;
  final String tenDichVu;
  final String moTa;
  final double gia;
  final String? hinhAnh;

  HotelServiceModel({
    required this.id,
    required this.tenDichVu,
    required this.moTa,
    required this.gia,
    this.hinhAnh,
  });

  factory HotelServiceModel.fromJson(Map<String, dynamic> json) {
    return HotelServiceModel(
      id: json['_id'],
      tenDichVu: json['tenDichVu'],
      moTa: json['moTa'] ?? '',
      gia: (json['gia'] as num).toDouble(),
      hinhAnh: json['hinhAnh'],
    );
  }
}
