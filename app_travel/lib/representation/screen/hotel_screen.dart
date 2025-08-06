import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/representation/widgets/item_hotel_widget.dart';

class HotelScreen extends StatefulWidget {
  static const String routeName = '/hotel_screen';

  @override
  _HotelScreenState createState() => _HotelScreenState();
}

class _HotelScreenState extends State<HotelScreen> {
  late List<HotelModel> filteredHotels;
  late List<HotelModel> suggestedHotels;
  late String selectedDestination;
  late DateTime startDate;
  late DateTime endDate;
  late String guestAndRoomDescription;
  String? noResultMessage;

  String selectedSort = 'Mặc định';
  final List<String> sortOptions = ['Mặc định', 'Giá tăng dần', 'Giá giảm dần'];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();

    final args = ModalRoute.of(context)!.settings.arguments as Map<String, dynamic>;

    selectedDestination = args['destination'];
    startDate = args['startDate'];
    endDate = args['endDate'];
    guestAndRoomDescription = args['guestAndRoom'];
    List<dynamic> rawHotels = args['hotels'];
    List<dynamic> rawSuggestions = args['suggestions'] ?? [];

    filteredHotels = rawHotels.map((json) => HotelModel.fromJson(json)).toList();
    suggestedHotels = rawSuggestions.map((json) => HotelModel.fromJson(json)).toList();
    noResultMessage = args['message'];

    _sortHotels(); // sắp xếp ban đầu nếu có
  }

  void _sortHotels() {
    if (selectedSort == 'Giá tăng dần') {
      filteredHotels.sort((a, b) => a.price.compareTo(b.price));
    } else if (selectedSort == 'Giá giảm dần') {
      filteredHotels.sort((a, b) => b.price.compareTo(a.price));
    }
  }

  @override
  Widget build(BuildContext context) {
    final bool hasHotels = filteredHotels.isNotEmpty;

    return Scaffold(
      appBar: AppBar(
        title: Text('Khách sạn tại $selectedDestination'),
        backgroundColor: Colors.blue,
      ),
      body: Column(
        children: [
          Padding(
  padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 10),
  child: Container(
    padding: const EdgeInsets.symmetric(horizontal: 12.0, vertical: 8.0),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(12.0),
      boxShadow: [
        BoxShadow(
          color: Colors.grey.withOpacity(0.2),
          spreadRadius: 2,
          blurRadius: 6,
          offset: const Offset(0, 3),
        ),
      ],
      border: Border.all(color: Colors.grey.shade300),
    ),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        const Row(
          children: [
            Icon(Icons.sort, color: Colors.blue),
            SizedBox(width: 8),
            Text(
              'Sắp xếp theo:',
              style: TextStyle(fontWeight: FontWeight.w500),
            ),
          ],
        ),
        DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            value: selectedSort,
            icon: const Icon(Icons.arrow_drop_down),
            items: sortOptions.map((String value) {
              return DropdownMenuItem<String>(
                value: value,
                child: Text(
                  value,
                  style: const TextStyle(fontWeight: FontWeight.w500),
                ),
              );
            }).toList(),
            onChanged: (String? newValue) {
              if (newValue != null) {
                setState(() {
                  selectedSort = newValue;
                  _sortHotels();
                });
              }
            },
          ),
        ),
      ],
    ),
  ),
),

          Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8.0),
              child: hasHotels ? _buildHotelList(filteredHotels) : _buildNoResultSuggestion(),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHotelList(List<HotelModel> hotels) {
    return SingleChildScrollView(
      child: Column(
        children: hotels.map((hotel) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
            child: ItemHotelWidget(
              hotelModel: hotel,
              startDate: startDate,
              endDate: endDate,
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildNoResultSuggestion() {
    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Text(
              noResultMessage ??
                  'Không tìm thấy khách sạn phù hợp tại $selectedDestination.',
              style: const TextStyle(fontSize: 16, color: Colors.red),
              textAlign: TextAlign.center,
            ),
          ),
          const SizedBox(height: 20),
          if (suggestedHotels.isNotEmpty) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              child: Text(
                'Gợi ý khách sạn khác:',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
            ),
            const SizedBox(height: 10),
            ...suggestedHotels.map((hotel) {
              return Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
                child: ItemHotelWidget(
                  hotelModel: hotel,
                  startDate: startDate,
                  endDate: endDate,
                ),
              );
            }).toList(),
          ] else
            const Center(
              child: Text(
                'Không có gợi ý khách sạn nào vào thời điểm này.',
                style: TextStyle(fontSize: 16, color: Colors.grey),
              ),
            ),
        ],
      ),
    );
  }
}
