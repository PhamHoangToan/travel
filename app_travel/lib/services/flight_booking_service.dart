import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:travel_app/Data/model/flight_booking_model.dart';
import 'package:travel_app/config.dart';

class FlightBookingService {
  Future<List<FlightBooking>> fetchUserFlightBookings(String token) async {
    final url = Uri.parse('${Config.apiURL}/user/flight-bookings');
    try {
      final response = await http.get(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final Map<String, dynamic> responseData = json.decode(response.body);
        if (responseData['success'] == true && responseData['data'] is List) {
          final List<dynamic> data = responseData['data'];
          return data.map((json) => FlightBooking.fromJson(json)).toList();
        } else {
          throw Exception('Invalid response format: Expected success and data array');
        }
      } else {
        throw Exception('Failed to load flight bookings: ${response.statusCode} - ${response.body}');
      }
    } catch (e) {
      throw Exception('Error fetching flight bookings: $e');
    }
  }

  Future<bool> cancelFlightBooking(String id, String token) async {
  final url = Uri.parse('${Config.apiURL}/flight-bookings/cancel/$id');
  final response = await http.delete(
    url,
    headers: {'Authorization': 'Bearer $token'},
  );

  print("🚨 Huỷ vé response: ${response.statusCode} - ${response.body}");
  return response.statusCode == 200;
}

}