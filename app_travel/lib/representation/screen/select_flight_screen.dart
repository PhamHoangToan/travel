import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/representation/widgets/item_flight_widget.dart';
import 'package:travel_app/services/FlightService.dart';

class SelectFlightScreen extends StatefulWidget {
  static const String routeName = '/select_flight_screen';

  final String departure;
  final String destinations;
  final String departureDate;

  const SelectFlightScreen({
    Key? key,
    required this.departure,
    required this.destinations,
    required this.departureDate,
  }) : super(key: key);

  @override
  _SelectFlightScreenState createState() => _SelectFlightScreenState();
}

class _SelectFlightScreenState extends State<SelectFlightScreen> {
  final FlightService flightService = FlightService();
  List<FlightModel> flights = [];
  bool isLoading = true;

  @override
  void initState() {
    super.initState();
    fetchFlights();
  }

  Future<void> fetchFlights() async {
    try {
      List<FlightModel> fetchedFlights = [];

      final List<dynamic> flightData = await flightService.searchFlights(
  widget.departure,
  widget.destinations, // hoặc widget.destination nếu bạn rename lại
  widget.departureDate,
);

print("🔹 Dữ liệu từ API (${widget.departure} ➝ ${widget.destinations}): $flightData");

if (flightData.isEmpty) {
  print("⚠️ Không có chuyến bay từ ${widget.departure} đến ${widget.destinations}!");
} else {
  fetchedFlights.addAll(flightData.map((flight) {
    return FlightModel(
      idflight: flight['_id'] ?? '',
      airlineName: flight['hangHangKhong'] ?? 'Unknown Airline',
      departure: flight['diemDi'] ?? 'Unknown',
      destination: flight['diemDen'] ?? 'Unknown',
      departureTime: DateTime.tryParse(flight['ngayGioKhoiHanh']) ?? DateTime.now(),
      arrivalTime: DateTime.tryParse(flight['ngayGioKhoiHanh'])?.add(
            Duration(minutes: int.tryParse(flight['thoiGianBay'].toString()) ?? 120),
          ) ??
          DateTime.now(),
      seatClass: "Economy",
      seatCount: int.tryParse(flight['soGheConLai'].toString()) ?? 100,
      ticketPrice: double.tryParse(flight['giaVe'].toString()) ?? 1000.0,
      flightStatus: flight['trangThai'] ?? 'Available',
      image: flight['flightImage'] ?? 'default.png',
      ticketTypes: [],
    );
  }));
}

      print(" Tổng số chuyến bay tìm thấy: ${fetchedFlights.length}");

      setState(() {
        flights = fetchedFlights;
        isLoading = false;
      });
    } catch (e) {
      print(" Lỗi khi fetch chuyến bay: $e");
      setState(() {
        isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Chọn chuyến bay"),
        backgroundColor: Colors.blue,
      ),
      body: isLoading
          ? const Center(child: CircularProgressIndicator())
          : flights.isEmpty
              ? const Center(child: Text("Không có chuyến bay nào!"))
              : ListView.builder(
                  itemCount: flights.length,
                  itemBuilder: (context, index) {
                    return ItemFlightWidget(flightModel: flights[index]);
                  },
                ),
    );
  }
}
