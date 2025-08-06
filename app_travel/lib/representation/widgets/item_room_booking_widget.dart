import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/core/constants/dismension_constants.dart';
import 'package:travel_app/representation/screen/room_detail_screen.dart';

class ItemRoomBookingWidget extends StatelessWidget {
  final Room room;
  final List<DateTime> bookedDates;
  final List<HotelModel> hotels;
  final DateTime startDate;
  final DateTime endDate;

  const ItemRoomBookingWidget({
    Key? key,
    required this.room,
    required this.bookedDates,
    required this.hotels,
    required this.startDate,
    required this.endDate,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: kDefaultPadding),
      padding: const EdgeInsets.all(kDefaultPadding),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(kItemPadding),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 8,
            spreadRadius: 2,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          /// Room info and image
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              /// Info
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      room.tenPhong,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: kMinPadding),
                  
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.blue[50],
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        'Loại phòng: ${room.tenLp ?? "Không xác định"}',
                        style: TextStyle(
                          color: Colors.blue[800],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                    const SizedBox(height: kMinPadding),
                    Row(
                      children: [
                        Icon(
                          room.mayLanh ? Icons.ac_unit : Icons.wb_sunny,
                          size: 20,
                        ),
                        const SizedBox(width: kMinPadding),
                        Text(room.mayLanh ? 'Air Conditioning' : 'No AC'),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: kDefaultPadding),
              /// Image
              ClipRRect(
                borderRadius: BorderRadius.circular(kMinPadding),
                child: Image.network(
                  room.hinhAnhPhong,
                  width: 120,
                  height: 100,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) =>
                      const Icon(Icons.broken_image, size: 100),
                ),
              ),
            ],
          ),

        

          /// Price and Choose Button
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Price: ${room.gia.toStringAsFixed(0)} VND',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
              ElevatedButton(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => RoomDetailScreen(
                        room: room,
                        bookedDates: bookedDates,
                        hotels: hotels,
                        startDate: startDate,
                        endDate: endDate,
                      ),
                    ),
                  );
                },
                child: const Text('Choose'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.blue,
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                  textStyle: const TextStyle(fontSize: 14),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
