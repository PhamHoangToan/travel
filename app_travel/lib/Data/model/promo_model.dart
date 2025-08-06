class PromoModel {
  final String id;
  final String tenKhuyenMai;
  final String moTa;
  final int phanTramGiam;
  final DateTime ngayBatDau;
  final DateTime ngayKetThuc;
  final String dieuKienApDung;
  final String trangThai;
  final String creatorType;

  PromoModel({
    required this.id,
    required this.tenKhuyenMai,
    required this.moTa,
    required this.phanTramGiam,
    required this.ngayBatDau,
    required this.ngayKetThuc,
    required this.dieuKienApDung,
    required this.trangThai,
    required this.creatorType,
  });

  factory PromoModel.fromJson(Map<String, dynamic> json) {
    return PromoModel(
      id: json['_id'] ?? '',
      tenKhuyenMai: json['tenKhuyenMai'] ?? '',
      moTa: json['moTa'] ?? '',
      phanTramGiam: json['phanTramGiam'] ?? 0,
      ngayBatDau: DateTime.parse(json['ngayBatDau'] ?? DateTime.now().toString()),
      ngayKetThuc: DateTime.parse(json['ngayKetThuc'] ?? DateTime.now().toString()),
      dieuKienApDung: json['dieuKienApDung'] ?? '',
      trangThai: json['trangThai'] ?? '',
      creatorType: json['creatorType'] ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
        '_id': id,
        'tenKhuyenMai': tenKhuyenMai,
        'moTa': moTa,
        'phanTramGiam': phanTramGiam,
        'ngayBatDau': ngayBatDau.toIso8601String(),
        'ngayKetThuc': ngayKetThuc.toIso8601String(),
        'dieuKienApDung': dieuKienApDung,
        'trangThai': trangThai,
        'creatorType': creatorType,
      };

  String get displayText => "$tenKhuyenMai (Giảm $phanTramGiam%)";

  factory PromoModel.empty() {
    return PromoModel(
      id: '',
      tenKhuyenMai: '',
      moTa: '',
      phanTramGiam: 0,
      ngayBatDau: DateTime.now(),
      ngayKetThuc: DateTime.now().subtract(const Duration(days: 1)),
      dieuKienApDung: '',
      trangThai: '',
      creatorType: '',
    );
  }

  bool get isValid {
    final now = DateTime.now();
    return tenKhuyenMai.isNotEmpty && now.isBefore(ngayKetThuc);
  }
}