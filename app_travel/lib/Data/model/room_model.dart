import 'package:travel_app/config.dart';

class Room {
  final String id;
  final String tenPhong;
  final double gia;
  final int soLuongPhong;
  final bool mayLanh;
  final bool wifi;
  final String idLp;
  final String tenLp;
  final String hinhAnhPhong;
  final String idks;
  final List<DateTime> availableDates;

  // Các trường phụ để đặt phòng
  DateTime? startDate;
  DateTime? ngayTraPhong;
  DateTime? paymentDeadline;
  List<dynamic>? selectedServices;
  String? note;

  Room({
    required this.id,
    required this.tenPhong,
    required this.gia,
    required this.soLuongPhong,
    required this.mayLanh,
    required this.wifi,
    required this.idLp,
    required this.tenLp,
    required this.hinhAnhPhong,
    required this.idks,
    required this.availableDates,
    this.startDate,
    this.ngayTraPhong,
    this.paymentDeadline,
    this.selectedServices,
    this.note,
  });

  
  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'tenPhong': tenPhong,
      'gia': gia,
      'soLuongPhong': soLuongPhong,
      'mayLanh': mayLanh,
      'wifi': wifi,
      'idLp': idLp,
      'tenLp': tenLp,
      'hinhAnhPhong': hinhAnhPhong,
      'idks': idks,
      'availableDates': availableDates.map((e) => e.toIso8601String()).toList(),
      'startDate': startDate?.toIso8601String(),
      'ngayTraPhong': ngayTraPhong?.toIso8601String(),
      'paymentDeadline': paymentDeadline?.toIso8601String(),
      'services': selectedServices,
      'note': note,
    };
  }

  factory Room.empty() {
    return Room(
      id: '',
      tenPhong: '',
      gia: 0,
      soLuongPhong: 0,
      mayLanh: false,
      wifi: false,
      idLp: '',
      tenLp: '',
      hinhAnhPhong: '',
      idks: '',
      availableDates: [],
    );
  }
  factory Room.fromJson(Map<String, dynamic> json) {
  final phongData = json['phongId'] ?? json;

  final idLpData = phongData['idLp'];
  String idLp = '';
  String tenLp = '';

  if (idLpData is Map<String, dynamic>) {
    idLp = idLpData['_id'] ?? '';
    tenLp = idLpData['tenLp'] ?? '';
  } else if (idLpData is String) {
    idLp = idLpData;
    tenLp = 'Không xác định';
  }

  final hotelData = phongData['idks'];
  String idks = hotelData is Map<String, dynamic> ? hotelData['_id'] ?? '' : hotelData?.toString() ?? '';

  final imageUrl = (phongData['hinhAnhPhong'] != null && phongData['hinhAnhPhong'] != '')
      ? "${Config.baseImageURL}/${phongData['hinhAnhPhong']}"
      : '';

  final availableDates = (phongData['availableDates'] as List<dynamic>?)
          ?.map((e) => DateTime.tryParse(e.toString()))
          .whereType<DateTime>()
          .toList() ??
      [];

  return Room(
    id: phongData['_id'] ?? '',
    tenPhong: phongData['tenPhong'] ?? '',
    gia: (phongData['gia'] ?? 0).toDouble(),
    soLuongPhong: phongData['soLuongPhong'] ?? 0,
    mayLanh: phongData['mayLanh'] ?? false,
    wifi: phongData['wifi'] ?? false,
    idLp: idLp,
    tenLp: tenLp,
    hinhAnhPhong: imageUrl,
    idks: idks,
    availableDates: availableDates,
    startDate: DateTime.tryParse(json['startDate'] ?? ''),
    ngayTraPhong: DateTime.tryParse(json['endDate'] ?? ''),
    selectedServices: json['services'],
    note: json['note'],
  );
}

}
