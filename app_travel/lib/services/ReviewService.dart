import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/review_model.dart';
import 'package:travel_app/config.dart';
Future<List<DanhGia>> getDanhGiaByKhachSan(String idKhachSan) async {
  final response = await http.get(Uri.parse('${Config.apiURL}/danhgia/ks/$idKhachSan'));

  if (response.statusCode == 200) {
    final body = jsonDecode(response.body);
    final List<dynamic> danhGiaData = body['data'];
    return danhGiaData.map((item) => DanhGia.fromJson(item)).toList();
  } else {
    throw Exception('Lỗi khi tải đánh giá');
  }
}
 Future<Map<String, dynamic>> taoDanhGia({
  required int rating,
  String? binhLuan,
  required String idKhachHang,
  String? idDuThuyen, // 👈 Đổi từ idTour sang idDuThuyen
  String? idKhachSan,
  String? idCabin,
  String? idCar,
}) async {
  final url = Uri.parse('${Config.apiURL}/danhgia');
  try {
    final Map<String, dynamic> payload = {
      "rating": rating,
      "binhLuan": binhLuan ?? "",
      "idKhachHang": idKhachHang,
    };

    if (idKhachSan != null) payload["idKhachSan"] = idKhachSan;
    if (idDuThuyen != null) payload["idDuThuyen"] = idDuThuyen; // 👈 dùng idDuThuyen
    if (idCabin != null) payload["idCabin"] = idCabin;
    if (idCar != null) payload["idCar"] = idCar;

    final response = await http.post(
      url,
      headers: {"Content-Type": "application/json"},
      body: jsonEncode(payload),
    );

    final data = jsonDecode(response.body);

    return {
      "statusCode": response.statusCode,
      "success": data["success"] ?? false,
      "data": data["data"],
      "message": data["message"] ?? "Không rõ phản hồi",
    };
  } catch (e) {
    return {
      "statusCode": 500,
      "success": false,
      "message": "Lỗi mạng hoặc server: ${e.toString()}",
    };
  }
}

Future<Map<String, dynamic>> layDanhGiaTheoCar(String idCar) async {
  final url = Uri.parse('${Config.apiURL}/danhgia/car/$idCar');

  try {
    final response = await http.get(url);

    final data = jsonDecode(response.body);

    return {
      "statusCode": response.statusCode,
      "success": data["success"] ?? false,
      "data": data["data"] ?? [],
      "message": data["message"] ?? "",
    };
  } catch (e) {
    return {
      "statusCode": 500,
      "success": false,
      "data": [],
      "message": "Lỗi kết nối: ${e.toString()}",
    };
  }
}


 Future<Map<String, dynamic>> layDanhGiaTheoDuThuyen(String idDuThuyen) async {
    final url = Uri.parse('${Config.apiURL}/danhgia/duthuyen/$idDuThuyen');

    try {
      final response = await http.get(url);

      final data = jsonDecode(response.body);
      return {
        "statusCode": response.statusCode,
        "success": data["success"] ?? false,
        "data": data["data"] ?? [],
        "message": data["message"] ?? "",
      };
    } catch (e) {
      return {
        "statusCode": 500,
        "success": false,
        "data": [],
        "message": "Lỗi kết nối hoặc server: ${e.toString()}",
      };
    }
  }