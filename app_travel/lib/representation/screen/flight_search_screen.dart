import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/representation/screen/select_flight_screen.dart';
import 'package:travel_app/services/FlightService.dart';

class FlightSearchScreen extends StatefulWidget {
  static const String routeName = '/Flight_Screen';

  @override
  _FlightSearchScreenState createState() => _FlightSearchScreenState();
}

class _FlightSearchScreenState extends State<FlightSearchScreen> {
  String? departureLocation;
  String? arrivalLocation;
  Set<String> departureList = {};
  Set<String> destinationList = {};
  TextEditingController departureDateController = TextEditingController();

  @override
  void initState() {
    super.initState();
    loadLocationsFromFlights();
  }

  Future<void> loadLocationsFromFlights() async {
    try {
      final flightsData = await fetchFlights();
      setState(() {
        departureList = flightsData.map((f) => f.departure).toSet();
        destinationList = flightsData.map((f) => f.destination).toSet();
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Không thể tải danh sách chuyến bay')),
      );
    }
  }

  void _searchFlights() {
    if (departureLocation == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Vui lòng chọn điểm đi")),
      );
    } else if (arrivalLocation == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Vui lòng chọn điểm đến")),
      );
    } else {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (context) => SelectFlightScreen(
            departure: departureLocation!,
            destinations: arrivalLocation!,
            departureDate: departureDateController.text,
          ),
        ),
      );
    }
  }

  void _selectDeparture() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Chọn điểm đi"),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: departureList.map((dep) {
              return ListTile(
                title: Text(dep),
                onTap: () {
                  setState(() {
                    departureLocation = dep;
                  });
                  Navigator.pop(context);
                },
              );
            }).toList(),
          ),
        ),
      ),
    );
  }

  void _selectArrival() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Chọn điểm đến"),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: destinationList.map((dest) {
              return ListTile(
                title: Text(dest),
                onTap: () {
                  setState(() {
                    arrivalLocation = dest;
                  });
                  Navigator.pop(context);
                },
              );
            }).toList(),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text("Tìm kiếm chuyến bay"),
        backgroundColor: Colors.blue,
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            TextField(
              readOnly: true,
              onTap: _selectDeparture,
              controller: TextEditingController(
                text: departureLocation ?? 'Chọn điểm đi',
              ),
              decoration: InputDecoration(
                labelText: 'From',
                border: OutlineInputBorder(),
              ),
            ),
            SizedBox(height: 10),
            TextField(
              readOnly: true,
              onTap: _selectArrival,
              controller: TextEditingController(
                text: arrivalLocation ?? 'Chọn điểm đến',
              ),
              decoration: InputDecoration(
                labelText: 'To',
                suffixIcon: Icon(Icons.flight_land),
                border: OutlineInputBorder(),
              ),
            ),
            SizedBox(height: 10),
            TextField(
              controller: departureDateController,
              readOnly: true,
              decoration: InputDecoration(
                labelText: 'Departure Date',
                border: OutlineInputBorder(),
              ),
              onTap: () async {
                DateTime? pickedDate = await showDatePicker(
                  context: context,
                  initialDate: DateTime.now(),
                  firstDate: DateTime.now(),
                  lastDate: DateTime(2026),
                );
                if (pickedDate != null) {
                  setState(() {
                    departureDateController.text =
                        pickedDate.toIso8601String().split('T')[0];
                  });
                }
              },
            ),
            SizedBox(height: 20),
            ElevatedButton(
              onPressed: _searchFlights,
              child: Text("Search Flights"),
            ),
          ],
        ),
      ),
    );
  }
}
