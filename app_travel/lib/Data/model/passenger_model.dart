class KhachHangModel {
  final String id;
  String? name;
  final String? email;
  final String? password;
  final String? cccd;
  final DateTime? ngaySinh;
  final String? idDatPhong;
  String? token;
  final String? sdt; // Changed from soDienThoai to sdt to match backend schema

  KhachHangModel({
    required this.id,
    this.name,
    this.email,
    this.password,
    this.cccd,
    this.ngaySinh,
    this.idDatPhong,
    this.token,
    this.sdt,
  });

  factory KhachHangModel.fromJson(Map<String, dynamic> json) {

  return KhachHangModel(
    id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
    name: json['name'] as String?,
    email: json['email'] as String?,
    password: json['password'] as String?,
    cccd: json['cccd'] as String?,
    ngaySinh: json['ngaySinh'] != null
        ? DateTime.tryParse(json['ngaySinh'] as String)
        : null,
    idDatPhong: json['idDatPhong'] as String?,
    token: json['token'] as String?,
    sdt: json['sdt'] as String?,
  );
}


  Map<String, dynamic> toJson() {
    return {
     'id': id,
      'name': name,
      'email': email,
      'password': password,
      'cccd': cccd,
      'ngaySinh': ngaySinh?.toIso8601String(),
      'idDatPhong': idDatPhong,
      'token': token,
      'sdt': sdt, // Use sdt
    };
  }

  KhachHangModel copyWith({
    String? id,
    String? name,
    String? email,
    String? password,
    String? cccd,
    DateTime? ngaySinh,
    String? idDatPhong,
    String? token,
    String? sdt,
  }) {
    return KhachHangModel(
      id: id ?? this.id,
      name: name ?? this.name,
      email: email ?? this.email,
      password: password ?? this.password,
      cccd: cccd ?? this.cccd,
      ngaySinh: ngaySinh ?? this.ngaySinh,
      idDatPhong: idDatPhong ?? this.idDatPhong,
      token: token ?? this.token,
      sdt: sdt ?? this.sdt,
    );
  }
}