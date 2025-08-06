import 'package:travel_app/config.dart';

class HotelModel {
  final String id;
  final String hotelImage;
  final String hotelName;
  final String location;
  final String describe;
  final String awayKilometer;
  final double star;
  final int numberOfReview;
  final double price;
  final double kinhDo;
  final double viDo;

  HotelModel({
    required this.id,
    required this.hotelImage,
    required this.hotelName,
    required this.location,
    required this.describe,
    required this.awayKilometer,
    required this.star,
    required this.numberOfReview,
    required this.price,
    required this.kinhDo,
    required this.viDo,
  });

  factory HotelModel.fromJson(Map<String, dynamic> json) {
    return HotelModel(
      id: json['idks']?.toString() ?? json['hotelId']?.toString() ?? json['_id']?.toString() ?? '',
      hotelImage: json['hinhAnh'] != null
          ? "${Config.baseImageURL}/${json['hinhAnh']}"
          : '',
      hotelName: json['tenKS'] ?? '',
      location: json['diaChi'] ?? '',
      describe: json['moTa'] ?? '',
      awayKilometer: json['awayKilometer'] ?? 'N/A',
      star: (json['soSao'] is int)
          ? (json['soSao'] as int).toDouble()
          : (json['soSao']?.toDouble() ?? 0.0),
      numberOfReview: json['soPhong'] ?? 0,
      price: json['gia']?.toDouble() ?? 0.0,
      kinhDo: json['kinhDo']?.toDouble() ?? 0.0,
      viDo: json['viDo']?.toDouble() ?? 0.0,
    );
  }
  factory HotelModel.empty() {
  return HotelModel(
    id: '',
    hotelImage: '',
    hotelName: '',
    location: '',
    describe: '',
    awayKilometer: '',
    star: 0,
    numberOfReview: 0,
    price: 0,
    kinhDo: 0,
    viDo: 0,
  );
}

}
