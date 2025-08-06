import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/Yatch_model.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/config.dart';

class DuThuyenService {
  static const String _baseUrl = '${Config.apiURL}'; 
 static Future<List<DuThuyen>> fetchAllDuThuyen() async {
  try {
    final response = await http.get(Uri.parse('$_baseUrl/duthuyen/random'));

    if (response.statusCode == 200) {
      final jsonBody = jsonDecode(response.body);

      // Nếu phản hồi là object chứa 'data' -> lấy 'data'
      final List<dynamic> data = jsonBody is List
          ? jsonBody
          : (jsonBody['data'] as List<dynamic>? ?? []);

      return data.map((json) => DuThuyen.fromJson(json)).toList();
    } else {
      throw Exception('Lỗi khi tải dữ liệu: ${response.statusCode}');
    }
  } catch (e) {
    throw Exception('Lỗi khi gọi API fetchAllDuThuyen: $e');
  }
}

  static Future<Map<String, List<String>>> fetchDiemDiVaDiemDen() async {
  final url = Uri.parse('$_baseUrl/diem-di-diem-den');

  try {
    final response = await http.get(url);

    if (response.statusCode == 200) {
      final data = json.decode(response.body);

      final diemDiRaw = data['diemDi'] as List<dynamic>? ?? [];
      final diemDenRaw = data['diemDen'] as List<dynamic>? ?? [];

      final diemDi = diemDiRaw.whereType<String>().toList();
      final diemDen = diemDenRaw.whereType<String>().toList();

      return {
        'diemDi': diemDi,
        'diemDen': diemDen,
      };
    } else {
      throw Exception('Lỗi server: ${response.statusCode}');
    }
  } catch (e) {
    throw Exception('Không thể lấy dữ liệu: $e');
  }
}
static Future<Map<String, dynamic>> fetchDuThuyenByFilter({
  required String diemDi,
  required String diemDen,
  required String thoiGianKhoiHanh,
}) async {
  final uri = Uri.parse('$_baseUrl/select').replace(
    queryParameters: {
      'diemDi': diemDi.trim(),
      'diemDen': diemDen.trim(),
      'thoiGianKhoiHanh': thoiGianKhoiHanh,
    },
  );

  try {
    final response = await http.get(uri);

    if (response.statusCode == 200) {
      final jsonData = json.decode(response.body);
      final resultType = jsonData['resultType'];
      final message = jsonData['message'];
      final data = jsonData['data'];

      final List<Map<String, dynamic>> rawList =
          data != null ? List<Map<String, dynamic>>.from(data) : [];

      return {
        'resultType': resultType,
        'message': message,
        'duThuyenList': rawList,
      };
    } else {
      final error = json.decode(response.body);
      throw Exception('Lỗi server: ${response.statusCode} - ${error['message']}');
    }
  } catch (e) {
    throw Exception('❌ Lỗi khi gọi API lọc du thuyền: $e');
  }
}


// Đổi nếu cần

  static Future<List<Cabin>> getAvailableCabins({
    required String yachtId,
    required String scheduleId,
  }) async {
    try {
      final url = Uri.parse('$_baseUrl/availableCabin?yachtId=$yachtId&scheduleId=$scheduleId');
      final response = await http.get(url).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final List<dynamic> data = jsonDecode(response.body);
        return data.map((json) => Cabin.fromJson(json)).toList();
      } else {
        throw Exception('Lỗi từ server: ${response.statusCode} - ${response.body}');
      }
    } catch (e) {
      throw Exception('Lỗi kết nối: $e');
    }
  }
  static Future<String?> getScheduleId({
    required String yachtId,
    required DateTime selectedDate,
  }) async {
    try {
      final formattedDate = '${selectedDate.year.toString().padLeft(4, '0')}-'
                      '${selectedDate.month.toString().padLeft(2, '0')}-'
                      '${selectedDate.day.toString().padLeft(2, '0')}';

      final url = Uri.parse('$_baseUrl/lich-trinh?yachtId=$yachtId&date=$formattedDate');
      final response = await http.get(url).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['_id'] as String?;
      } else {
        throw Exception('Lỗi khi lấy ID lịch trình: ${response.body}');
      }
    } catch (e) {
      throw Exception('Lỗi kết nối khi lấy lịch trình: $e');
    }
  }

  static Future<List<DuThuyen>> fetchRandomDuThuyen() async {
    final response = await http.get(Uri.parse('${Config.apiURL}/duthuyen/random'));

    if (response.statusCode == 200) {
      final List<dynamic> data = json.decode(response.body);
      return data.map((json) => DuThuyen.fromJson(json)).toList();
    } else {
      throw Exception('Không thể tải danh sách du thuyền: ${response.statusCode}');
    }
  }
}

