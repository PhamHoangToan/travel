import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:travel_app/Data/model/bookingDetails_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import '../../config.dart';
import 'package:travel_app/Data/model/booking_model.dart';

class BookingService {
//   //  API đặt vé
//   static Future<bool> bookFlight(BookingDetails booking) async {
//   try {
//     final Uri url = Uri.parse("${Config.apiURL}/book-flight");

//     // Kiểm tra flightId, nếu không hợp lệ thì gửi cả flightInfo
//     bool isValidFlightId = booking.flightModel.idflight != null &&
//         booking.flightModel.idflight.trim().length == 24; // ObjectId MongoDB có 24 ký tự

//        final Map<String, dynamic> requestBody = {
//         "flightId": isValidFlightId
//             ? booking.flightModel.idflight.trim()
//             : "", // Chỉ gửi nếu hợp lệ
//            "bookingDetailsId" :booking.id,
//         "passengers": booking.passengers.map((p) => p.toJson()).toList(),
//         "totalPrice": booking.totalPrice,
//       };

//     // Nếu flightId không hợp lệ, gửi thêm flightInfo
//     if (!isValidFlightId) {
//       print("flightId không hợp lệ, gửi thêm flightInfo...");
//       requestBody["flightInfo"] = {
//         "airlineName": booking.flightModel.airlineName ?? "Unknown Airline",
//         "departure": booking.flightModel.departure ?? "Unknown",
//         "destination": booking.flightModel.destination ?? "Unknown",
//         "departureTime": booking.flightModel.departureTime.toIso8601String(),
//         "arrivalTime": booking.flightModel.arrivalTime.toIso8601String(),
//         "seatClass": booking.flightModel.seatClass ?? "Economy",
//         "seatCount": booking.flightModel.seatCount ?? 0,
//         "ticketPrice": booking.flightModel.ticketPrice ?? 0.0,
//         "flightStatus": booking.flightModel.flightStatus ?? "Scheduled",
//         "image": booking.flightModel.image ?? "",
//         "ticketTypes": booking.flightModel.ticketTypes ?? [],
//       };
//     }

//     print(" Gửi dữ liệu đặt vé: ${jsonEncode(requestBody)}"); // Debug log

//     // Gửi yêu cầu đến API backend của bạn để tìm chuyến bay từ cơ sở dữ liệu khác
//     final flightId = booking.flightModel.idflight.trim();
//     if (!isValidFlightId) {
//       final responseFlightInfo = await http.get(
//         Uri.parse("http://localhost:5000/flights/$flightId"),
//         headers: {"Content-Type": "application/json"},
//       );

//       if (responseFlightInfo.statusCode == 200) {
//         final flightData = jsonDecode(responseFlightInfo.body);
//         if (flightData != null) {
//           print(" Chuyến bay từ cơ sở dữ liệu khác: $flightData");
//           requestBody["flightInfo"] = flightData; // Sử dụng thông tin chuyến bay trả về từ API ngoài
//         }
//       } else {
//         print(" Không tìm thấy chuyến bay từ cơ sở dữ liệu ngoài: ${responseFlightInfo.body}");
//         return false;
//       }
//     }

//     final response = await http.post(
//       url,
//       headers: {"Content-Type": "application/json"},
//       body: jsonEncode(requestBody),
//     );

//     if (response.statusCode == 200) {
//       final responseData = jsonDecode(response.body);
//       print("Đặt vé thành công! Flight ID mới: ${responseData['flightId']}");

//       //  Cập nhật flightId mới từ API
//       booking.flightModel.idflight = responseData['flightId'];

//       return true;
//     } else {
//       print("API lỗi: ${response.statusCode} - ${response.body}");
//       return false;
//     }
//   } catch (e) {
//     print(" Lỗi kết nối hoặc xử lý: $e");
//     return false;
//   }
// }
  static Future<bool> bookFlight(BookingDetails booking) async {
    try {
      final Uri url1 = Uri.parse("${Config.bookingAPI1}");
      final Uri url2 = Uri.parse("${Config.bookingAPI2}");

      bool isValidFlightId = booking.flightModel.idflight != null &&
          booking.flightModel.idflight.trim().length == 24;

      final Map<String, dynamic> requestBody = {
        "flightId": isValidFlightId ? booking.flightModel.idflight.trim() : "",
        "bookingDetailsId": booking.id,
        "passengers": booking.passengers.map((p) => p.toJson()).toList(),
        "totalPrice": booking.totalPrice,
      };

      // Thêm flightInfo nếu ID không hợp lệ
      if (!isValidFlightId) {
        print("⚠️ flightId không hợp lệ, gửi thêm flightInfo...");
        requestBody["flightInfo"] = {
          "airlineName": booking.flightModel.airlineName ?? "Unknown Airline",
          "departure": booking.flightModel.departure ?? "Unknown",
          "destination": booking.flightModel.destination ?? "Unknown",
          "departureTime": booking.flightModel.departureTime.toIso8601String(),
          "arrivalTime": booking.flightModel.arrivalTime.toIso8601String(),
          "seatClass": booking.flightModel.seatClass ?? "Economy",
          "seatCount": booking.flightModel.seatCount ?? 0,
          "ticketPrice": booking.flightModel.ticketPrice ?? 0.0,
          "flightStatus": booking.flightModel.flightStatus ?? "Scheduled",
          "image": booking.flightModel.image ?? "",
          "ticketTypes": booking.flightModel.ticketTypes ?? [],
          "selectedSeatNumbers": booking.selectedSeat,
        };
      }

      print("🔹 Gửi dữ liệu đặt vé đến Backend 1: ${jsonEncode(requestBody)}");

      // Gửi yêu cầu đến Backend 1
      final response1 = await http.post(
        url1,
        headers: {"Content-Type": "application/json"},
        body: jsonEncode(requestBody),
      );

      if (response1.statusCode == 200) {
        final responseData = jsonDecode(response1.body);
        print(
            "Backend 1: Đặt vé thành công! Flight ID mới: ${responseData['flightId']}");

        // Gán lại flightId mới
        booking.flightModel.idflight = responseData['flightId'];

        // Gửi tiếp đến Backend 2
        final response2 = await http.post(
          url2,
          headers: {"Content-Type": "application/json"},
          body: jsonEncode({
            ...requestBody,
            "flightId": responseData['flightId'], // đảm bảo gửi đúng ID
          }),
        );

        if (response2.statusCode == 201) {
          print("Backend 2: Đặt vé thành công!");
          return true;
        } else {
          print(" Backend 2 lỗi: ${response2.statusCode} - ${response2.body}");
          return false;
        }
      } else {
        print(" Backend 1 lỗi: ${response1.statusCode} - ${response1.body}");
        return false;
      }
    } catch (e) {
      print("Lỗi kết nối hoặc xử lý: $e");
      return false;
    }
  }

  //  API thanh toán
  static Future<String?> processPayment(BookingDetails bookingDetails) async {
    String apiUrl = "${Config.apiURL}/success";

    if (bookingDetails.flightModel == null ||
        bookingDetails.flightModel?.idflight == null) {
      print("Lỗi: flightModel hoặc flightId bị null!");
      return null;
    }

    print("Đang gửi yêu cầu lấy thông tin chuyến bay từ MongoDB...");
    print("flightId gửi đi: ${bookingDetails.flightModel?.idflight}");

    // 🛠 Load lại thông tin chuyến bay từ database
    final flightResponse = await http.get(
      Uri.parse("${Config.apiURL}/${bookingDetails.flightModel!.idflight}"),
      headers: {"Content-Type": "application/json"},
    );

    if (flightResponse.statusCode == 200) {
      var flightData = jsonDecode(flightResponse.body);
      bookingDetails = BookingDetails(
        //  Gán lại toàn bộ object
        id: bookingDetails.id,
        passengers: bookingDetails.passengers,
        flightModel: FlightModel.fromJson(flightData),
        invoice: bookingDetails.invoice,
        totalPrice: bookingDetails.totalPrice, selectedSeat: [],
      ); // Cập nhật dữ liệu mới
      print(" Tải lại chuyến bay thành công: ${bookingDetails.flightModel}");
    } else {
      print(" Không tìm thấy chuyến bay trong DB!");
      return null;
    }

    print(
        " Đang gửi yêu cầu thanh toán với dữ liệu: ${jsonEncode(bookingDetails.toJson())}");

    try {
      var response = await http.post(
        Uri.parse(apiUrl),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({
          "flightId": bookingDetails.flightModel!.idflight,
          "email": bookingDetails.passengers[0].email,
          "orderId": bookingDetails.id,
          "totalPrice": bookingDetails.totalPrice,
          "paymentMethod": "Ví điện tử",
        }),
      );

      print("📥 Response: ${response.statusCode} - ${response.body}");

      if (response.statusCode == 200) {
        var data = jsonDecode(response.body);
        return data['qrCode'];
      } else {
        print("Lỗi API: ${response.body}");
        return null;
      }
    } catch (e) {
      print("Lỗi kết nối: $e");
      return null;
    }
  }

  static Future<String?> processMoMoPayment(
      String orderId, int totalPrice, String email) async {
    final String apiUrl =
        "${Config.apiURL}/process-payment"; // Thay URL backend của bạn

    try {
      print(
          "Gửi request MoMo với orderId: $orderId, totalPrice: $totalPrice, email: $email");
      final response = await http.post(
        Uri.parse(apiUrl),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({
          "orderId": orderId,
          "totalPrice": totalPrice,
          "email": email,
        }),
      );

      if (response.statusCode == 200) {
        final responseData = jsonDecode(response.body);
        print("Thanh toán MoMo thành công!");
        return responseData["payUrl"];
        // Trả về link thanh toán
      } else {
        print("Lỗi khi gọi API: ${response.body}");
        print(" Lỗi từ backend: ${response.body}");
        return null;
      }
    } catch (error) {
      print(" Lỗi khi gửi request: $error");
      return null;
    }
  }

  Future<List<Booking>> fetchUserBookings(String token) async {
    print("Using token: $token");

    final response = await http.get(
      Uri.parse('${Config.apiURL}/my'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );

    if (response.statusCode == 200) {
      final decoded = json.decode(response.body);

      // Nếu trả về là một danh sách thì parse luôn
      if (decoded is List) {
        return decoded.map((json) => Booking.fromJson(json)).toList();
      }

      // Nếu backend gói dữ liệu trong key "data"
      if (decoded is Map && decoded['data'] is List) {
        final List<dynamic> data = decoded['data'];
        return data.map((json) => Booking.fromJson(json)).toList();
      }

      // Trường hợp không đúng định dạng
      throw Exception('Unexpected response format: $decoded');
    } else {
      throw Exception('Failed to load bookings: ${response.statusCode}');
    }
  }

  Future<bool> cancelBooking(String bookingId, String token) async {
  final response = await http.delete(
    Uri.parse('${Config.apiURL}/bookings/$bookingId'),
    headers: {
      'Authorization': 'Bearer $token',
    },
  );
  return response.statusCode == 200;
}


}
