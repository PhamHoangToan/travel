class DanhGia {
  final int rating;
  final String binhLuan;
  final String tenKhachHang;

  DanhGia({
    required this.rating,
    required this.binhLuan,
    required this.tenKhachHang,
  });

  factory DanhGia.fromJson(Map<String, dynamic> json) {
    return DanhGia(
      rating: json['rating'],
      binhLuan: json['binhLuan'],
      tenKhachHang: json['idKhachHang']['name'], 
    );
  }
}
