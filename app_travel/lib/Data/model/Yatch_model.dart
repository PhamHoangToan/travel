class DuThuyen {
  final String? id;
  final String? tenDuThuyen;
  final String diemDi;
  final String diemDen;
  final DateTime thoiGianKhoiHanh;
  final String? moTa;
  final String? trangThai;
  final List<String>? hinhAnh;
  final num? gia;
  final int? soCabin;
  final int? soSao;
  final List<String>? tienNghi;
  final String? chuDuThuyenId;
  final DateTime? ngayTao;

  DuThuyen({
    this.id,
    this.tenDuThuyen,
    required this.diemDi,
    required this.diemDen,
    required this.thoiGianKhoiHanh,
    this.moTa,
    this.trangThai,
    this.hinhAnh,
    this.gia,
    this.soCabin,
    this.soSao,
    this.tienNghi,
    this.chuDuThuyenId,
    this.ngayTao,
  });

  factory DuThuyen.fromJson(Map<String, dynamic> json) {
  return DuThuyen(
    id: json['_id'] is String ? json['_id'] as String? : json['_id']?.toString(),
    tenDuThuyen: json['tenDuThuyen'] is String
        ? json['tenDuThuyen'] as String
        : (json['tenDuThuyen'] is Map
            ? json['tenDuThuyen']['vi']?.toString() ?? 'Tên du thuyền không xác định'
            : json['tenDuThuyen']?.toString() ?? 'Tên du thuyền không xác định'),
    diemDi: json['diemDi'] is String
        ? json['diemDi'] as String
        : (json['diemDi'] is Map
            ? json['diemDi']['vi']?.toString() ?? 'Điểm đi không xác định'
            : json['diemDi']?.toString() ?? 'Điểm đi không xác định'),
    diemDen: json['diemDen'] is String
        ? json['diemDen'] as String
        : (json['diemDen'] is Map
            ? json['diemDen']['vi']?.toString() ?? 'Điểm đến không xác định'
            : json['diemDen']?.toString() ?? 'Điểm đến không xác định'),
    thoiGianKhoiHanh: json['thoiGianKhoiHanh'] != null
        ? DateTime.tryParse(json['thoiGianKhoiHanh'].toString()) ?? DateTime.now()
        : DateTime.now(),
    moTa: json['moTa'] is String
        ? json['moTa'] as String
        : (json['moTa'] is Map
            ? json['moTa']['vi']?.toString() ?? ''
            : json['moTa']?.toString() ?? ''),
    trangThai: json['trangThai'] is String
        ? json['trangThai'] as String? ?? 'Không xác định'
        : json['trangThai']?.toString() ?? 'Không xác định',
    hinhAnh: (json['hinhAnh'] as List?)?.map((e) => e.toString()).toList() ?? [],
    gia: (json['gia'] as num?)?.toDouble() ?? 0.0,
    soCabin: (json['soCabin'] as num?)?.toInt() ?? 0,
    soSao: (json['soSao'] as num?)?.toInt() ?? 0,
    tienNghi: (json['tienNghi'] as List?)?.map((e) => e.toString()).toList() ?? [],
    chuDuThuyenId: json['chuDuThuyenId'] is String
        ? json['chuDuThuyenId'] as String?
        : json['chuDuThuyenId']?.toString(),
    ngayTao: json['ngayTao'] != null
        ? DateTime.tryParse(json['ngayTao'].toString()) ?? DateTime.now()
        : null,
  );
}

}