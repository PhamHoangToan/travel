import 'package:flutter/material.dart';
import 'package:travel_app/services/HotelService.dart';
import 'package:travel_app/Data/model/hotel_model.dart'; 

class SelectDestinationScreen extends StatefulWidget {
  static const String routeName = '/Select_Destination_screen';

  @override
  _SelectDestinationScreenState createState() => _SelectDestinationScreenState();
}

class _SelectDestinationScreenState extends State<SelectDestinationScreen> {
  List<String> destinations = [];
  bool isLoading = true;
  String? selectedCity; // Moved here

  @override
  void initState() {
    super.initState();
    fetchDestinations();
  }

  Future<void> fetchDestinations() async {
    try {
      final hotels = await HotelService.fetchHotels();
      final Set<String> uniqueDistricts = {};

      for (var hotel in hotels) {
        final addressParts = hotel.location.split(',');

        // Tìm quận từ địa chỉ
        final district = addressParts.firstWhere(
          (part) =>
              part.trim().toLowerCase().contains('quận') || 
              part.trim().toLowerCase().startsWith('q.'),   
          orElse: () => '',
        ).trim();

        if (district.isNotEmpty) {
          uniqueDistricts.add(district);
        }
      }

      setState(() {
        destinations = uniqueDistricts.toList()..sort(); 
        isLoading = false;
      });
    } catch (e) {
      setState(() {
        isLoading = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load destinations: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Select Destination'),
        backgroundColor: Colors.blue,
      ),
      body: isLoading
          ? Center(child: CircularProgressIndicator())
          : SafeArea(
              child: Column(
                children: [
                  Expanded(
                    child: ListView.builder(
                      itemCount: destinations.length,
                      itemBuilder: (context, index) {
                        final district = destinations[index];
                        return Padding(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 16.0, vertical: 8.0),
                          child: Container(
                            decoration: BoxDecoration(
                              color: selectedCity == district ? Colors.blue[100] : null,
                              border: Border.all(color: Colors.grey),
                              borderRadius: BorderRadius.circular(8.0),
                            ),
                            child: ListTile(
                              leading: Icon(Icons.location_pin, color: Colors.red),
                              title: Text(district),
                              onTap: () {
                                setState(() {
                                  selectedCity = district;
                                });
                              },
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16.0),
                    child: Column(
                      children: [
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: selectedCity != null
                                ? () {
                                    Navigator.of(context).pop(selectedCity);
                                  }
                                : null,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.lightBlue,
                              padding: EdgeInsets.symmetric(vertical: 16.0),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(8.0),
                              ),
                            ),
                            child: Text(
                              'Select',
                              style: TextStyle(fontSize: 16.0, color: Colors.white),
                            ),
                          ),
                        ),
                        SizedBox(height: 8.0),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: () {
                              Navigator.of(context).pop();
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.grey,
                              padding: EdgeInsets.symmetric(vertical: 16.0),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(8.0),
                              ),
                            ),
                            child: Text(
                              'Cancel',
                              style: TextStyle(fontSize: 16.0, color: Colors.white),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 16.0),
                ],
              ),
            ),
    );
  }
}
