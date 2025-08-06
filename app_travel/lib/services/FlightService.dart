

import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/flight_model.dart';

class FlightService {
  final String baseUrl = "http://10.0.2.2:5000/api/flights/search"; 


  Future<List<dynamic>> searchFlights(String origin, String destination, String date) async {
    final url = Uri.parse("$baseUrl/flights?origin=$origin&destination=$destination&date=$date");

    final response = await http.get(url);

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data;
    } else {
      print(" Lỗi khi lấy danh sách chuyến bay: ${response.body}");
      throw Exception("Lỗi khi gọi API chuyến bay");
    }
  }
}
Future<List<FlightModel>> fetchFlights() async {
  try {
    final response = await http.get(Uri.parse('http://10.0.2.2:5000/api/flights'));
    
    print("Response status: ${response.statusCode}");
    
    if (response.statusCode == 200) {
      final List<dynamic> jsonData = jsonDecode(response.body);
      print("Số chuyến bay nhận được: ${jsonData.length}");
print(' Response JSON thô: ${response.body}');
      return jsonData.map((e) => FlightModel.fromDatabase(e)).toList();
    } else {

      print("Lỗi khi lấy dữ liệu chuyến bay: ${response.statusCode}");
      throw Exception('Failed to load flights');
    }
  } catch (e) {
    print("Đã xảy ra lỗi: $e");
    throw Exception('Failed to load flights');
  }
}

