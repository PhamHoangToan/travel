import 'package:travel_app/Data/model/Seat_model.dart';
import 'package:travel_app/Data/model/ticketType_model.dart';

class FlightModel {
  String idflight;
  final String airlineName;
  final String departure;
  final String destination;
  final DateTime departureTime;
  final DateTime arrivalTime;
  final String seatClass;
  final int seatCount;
  final double ticketPrice;
  final String flightStatus;
  final String image;
  final List<TicketTypeModel> ticketTypes;
  final List<String>? selectedSeat;
  final List<Seat>? selectedSeatDetail;

  FlightModel({
    required this.idflight,
    required this.airlineName,
    required this.departure,
    required this.destination,
    required this.departureTime,
    required this.arrivalTime,
    required this.seatClass,
    required this.seatCount,
    required this.ticketPrice,
    required this.flightStatus,
    required this.image,
    required this.ticketTypes,
    this.selectedSeat,
    this.selectedSeatDetail,
  });

  factory FlightModel.fromJson(Map<String, dynamic> json) {
     final rawSeats = json["selectedSeatDetail"] as List<dynamic>?;
    print("🛫 Parsing FlightModel: ${json["idflight"] ?? json["_id"]}");
  print("🪑 Raw selectedSeatDetail: $rawSeats");
    return FlightModel(
      idflight: json["idflight"] ?? json["id"] ?? json["_id"] ?? "",
      airlineName: json["airlineName"] ?? "",
      departure: json["departure"] ?? "",
      destination: json["destination"] ?? "",
      departureTime: json["departureTime"] != null
          ? DateTime.parse(json["departureTime"])
          : DateTime.now(),
      arrivalTime: json["arrivalTime"] != null
          ? DateTime.parse(json["arrivalTime"])
          : DateTime.now(),
      seatClass: json["seatClass"] ?? "Economy",
      seatCount: json["seatCount"] ?? 0,
      ticketPrice: (json["ticketPrice"] as num?)?.toDouble() ?? 0.0,
      flightStatus: json["flightStatus"] ?? "Scheduled",
      image: json["image"] ?? "",
      ticketTypes: (json["ticketTypes"] as List<dynamic>?)
              ?.map((e) => TicketTypeModel.fromJson(e))
              .toList() ??
          [],
      selectedSeat: (json["selectedSeat"] as List<dynamic>?)
          ?.map((e) => e.toString())
          .toList(),
      selectedSeatDetail: (json["selectedSeatDetail"] as List<dynamic>?)
          ?.map((e) => Seat.fromDatabase(e as Map<String, dynamic>))
          .toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      "id": idflight,
      "airlineName": airlineName,
      "departure": departure,
      "destination": destination,
      "departureTime": departureTime.toIso8601String(),
      "arrivalTime": arrivalTime.toIso8601String(),
      "seatClass": seatClass,
      "seatCount": seatCount,
      "ticketPrice": ticketPrice,
      "flightStatus": flightStatus,
      "image": image,
      "ticketTypes": ticketTypes.map((e) => e.toJson()).toList(),
      "selectedSeat": selectedSeat,
      "selectedSeatDetail": selectedSeatDetail?.map((e) => e.toJson()).toList(),
    };
  }

  factory FlightModel.fromDatabase(Map<String, dynamic> data) {
    return FlightModel(
      idflight: data["idflight"] ?? data["id"] ?? data["_id"] ?? "",
      airlineName: data['hangHangKhong'] ?? "",
      departure: data['diemDi'] ?? "",
      destination: data['diemDen'] ?? "",
      departureTime: data['ngayGioKhoiHanh'] != null
          ? DateTime.parse(data['ngayGioKhoiHanh'])
          : DateTime.now(),
      arrivalTime: data['ngayGioDen'] != null
          ? DateTime.parse(data['ngayGioDen'])
          : DateTime.now(),
      seatClass: data['hangGhe'] ?? "",
      seatCount: int.tryParse(data['soGheConLai'].toString()) ?? 0,
      ticketPrice: (data['giaVe'] as num?)?.toDouble() ?? 0.0,
      flightStatus: data['trangThai'] ?? "",
      image: data['flightImage'] ?? "",
      ticketTypes: (data['ticketTypes'] as List?)
              ?.map((e) => TicketTypeModel.fromJson(e))
              .toList() ??
          [],
      selectedSeat: data['selectedSeat'] != null
          ? List<String>.from(data['selectedSeat'])
          : [],
      selectedSeatDetail: data['selectedSeatDetail'] != null
          ? (data['selectedSeatDetail'] as List)
              .map((e) => Seat.fromDatabase(e))
              .toList()
          : [],
    );
  }

  factory FlightModel.empty() {
    return FlightModel(
      idflight: '',
      airlineName: '',
      departure: '',
      destination: '',
      departureTime: DateTime.now(),
      arrivalTime: DateTime.now(),
      seatClass: '',
      seatCount: 0,
      ticketPrice: 0,
      flightStatus: '',
      image: '',
      ticketTypes: [],
      selectedSeat: [],
      selectedSeatDetail: [],
    );
  }

  @override
  String toString() {
    return 'Điểm đi: $departure, Điểm đến: $destination';
  }
}
