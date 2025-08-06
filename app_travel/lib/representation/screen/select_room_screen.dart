import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/representation/widgets/item_room_booking_widget.dart';
import 'package:travel_app/services/HotelService.dart';
import 'package:travel_app/services/fetchRoomsByHotel.dart';

class SelectRoomScreen extends StatefulWidget {
  static const String routeName = '/select_room_screen';
  final String hotelId;
  final DateTime startDate;
  final DateTime endDate;

  const SelectRoomScreen({
    Key? key,
    required this.hotelId,
    required this.startDate,
    required this.endDate,
  }) : super(key: key);

  @override
  State<SelectRoomScreen> createState() => _SelectRoomScreenState();
}

class _SelectRoomScreenState extends State<SelectRoomScreen> {
  late final Future<List<Room>> _roomsFuture;
  late final Future<HotelModel> _hotelFuture;
  late final Future<List<DateTime>> _bookedDatesFuture;

  @override
  void initState() {
    super.initState();
    _roomsFuture = fetchRoomsByHotel(widget.hotelId);
    _hotelFuture = fetchHotelById(widget.hotelId);
    _bookedDatesFuture = fetchBookedDates(widget.hotelId);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Available Rooms'),
        backgroundColor: Colors.blue,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.black),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: FutureBuilder<List<Room>>(
        future: _roomsFuture,
        builder: (context, roomsSnapshot) {
          if (roomsSnapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (roomsSnapshot.hasError || !roomsSnapshot.hasData || roomsSnapshot.data!.isEmpty) {
            return const Center(child: Text('No rooms available or failed to load.'));
          }

          final rooms = roomsSnapshot.data!;

          return FutureBuilder<HotelModel>(
            future: _hotelFuture,
            builder: (context, hotelSnapshot) {
              if (hotelSnapshot.connectionState != ConnectionState.done) {
                return const Center(child: CircularProgressIndicator());
              }
              if (hotelSnapshot.hasError || hotelSnapshot.data == null) {
                return const Center(child: Text('Failed to load hotel info.'));
              }

              final hotel = hotelSnapshot.data!;

              return FutureBuilder<List<DateTime>>(
                future: _bookedDatesFuture,
                builder: (context, bookedDatesSnapshot) {
                  if (bookedDatesSnapshot.connectionState != ConnectionState.done) {
                    return const Center(child: CircularProgressIndicator());
                  }
                  if (bookedDatesSnapshot.hasError || bookedDatesSnapshot.data == null) {
                    return const Center(child: Text('Failed to load booked dates.'));
                  }

                  final bookedDates = bookedDatesSnapshot.data!;

                  return ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: rooms.length,
                    itemBuilder: (context, index) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: ItemRoomBookingWidget(
                          room: rooms[index],
                          bookedDates: bookedDates,
                          hotels: [hotel],
                          startDate: widget.startDate,
                          endDate: widget.endDate,
                        ),
                      );
                    },
                  );
                },
              );
            },
          );
        },
      ),
    );
  }
}
