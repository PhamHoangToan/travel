import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Tour_option.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/Data/model/favorite_response.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/CabinDetail_Screen.dart';
import 'package:travel_app/representation/screen/Checkout_screen.dart';
import 'package:travel_app/representation/screen/booking_screen.dart';
import 'package:travel_app/representation/screen/car_detail_screen.dart';
import 'package:travel_app/representation/screen/home_screen.dart';
import 'package:travel_app/representation/screen/room_detail_screen.dart';
import 'package:travel_app/services/FavoriteRoomService.dart';
import 'package:travel_app/services/car_service.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

class CartScreen extends StatefulWidget {
  static const routeName = '/cart_screen';
  final String token;
  const CartScreen({Key? key, required this.token}) : super(key: key);

  @override
  _CartScreenState createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  List<Room> favoriteRooms = [];
  List<Cabin> favoriteCabins = [];
  List<CarItem> favoriteCars = [];
  List<FlightModel> favoriteFlights = [];
  List<TourModel> favoriteTours = [];
  Set<String> selectedIds = {};
  bool isLoading = true;
  String? userId;
  Map<String, dynamic> unavailableItems = {
    'rooms': [],
    'cabins': [],
    'cars': [],
    'flights': [],
    'tours': []
  };

  @override
  void initState() {
    super.initState();
    loadFavorites();
  }

  Future<void> loadFavorites() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    userId = prefs.getString('userId');

    if (userId != null) {
      try {
        final response = await FavoriteRoomService.getAllFavorites(userId!);
        final unavailableResponse = await _fetchUnavailableItems(userId!);
        print('Raw Tour JSON: ${response.tours.map((t) => t.toJson())}');
        print('Unavailable Items: $unavailableResponse');
        setState(() {
          favoriteRooms = response.rooms;
          favoriteCabins = response.cabins;
          favoriteCars = response.cars;
          favoriteFlights = response.flights;
          favoriteTours = response.tours;
          unavailableItems = unavailableResponse;
          isLoading = false;
        });
        print('Updated unavailableItems: $unavailableItems');
        print('Favorite Rooms: ${favoriteRooms.map((r) => {
              'id': r.id,
              'tenPhong': r.tenPhong,
              'startDate': r.startDate,
              'endDate': r.ngayTraPhong
            }).toList()}');
        print("🎯 Tour đã lấy về: ${favoriteTours.length}");
        for (var t in favoriteTours) {
          print("🔹 ${t.tourName} - ${t.tourId}");
        }
      } catch (e) {
        setState(() => isLoading = false);
        print("Lỗi khi tải danh sách yêu thích: $e");
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Lỗi khi tải danh sách: $e')),
        );
      }
    }
  }

  Future<Map<String, dynamic>> _fetchUnavailableItems(String userId) async {
    try {
      final response = await http.get(
        Uri.parse('${Config.apiURL}/validate/$userId'),
        headers: {'Authorization': 'Bearer ${widget.token}'},
      );
      if (response.statusCode == 200) {
        final data = json.decode(response.body)['unavailable'];
        print('Raw unavailable response: $data'); // In dữ liệu thô
        return {
          'rooms': data['rooms'] ?? [],
          'cabins': data['cabins'] ?? [],
          'cars': data['cars'] ?? [],
          'flights': data['flights'] ?? [],
          'tours': data['tours'] ?? [],
        };
      } else {
        throw Exception(
            'Failed to load unavailable items: ${response.statusCode}');
      }
    } catch (e) {
      print("Lỗi khi kiểm tra availability: $e");
      return {
        'rooms': [],
        'cabins': [],
        'cars': [],
        'flights': [],
        'tours': []
      };
    }
  }

  bool isItemUnavailable(String type, String id, [String? optionId]) {
    final items = unavailableItems[type];

    if (items == null || items.isEmpty) {
      print('No unavailable items for $type');
      return false;
    }

    if (type == 'tours' && optionId != null) {
      print(
          '🔍 Checking tour with ID: $id, Option ID: $optionId in unavailableItems: $items');
      return items.any((item) {
        final tourId = _cleanId(item['tourId'] ?? item['_id']);
        final optId = _cleanId(item['optionId']);
        final match = tourId == id.trim() && optId == optionId.trim();
        print(
            '🎯 Tour ID: $tourId, Option ID: $optId, Input: $id / $optionId, Match: $match');
        return match;
      });
    }

    print('🔍 Checking $type with ID: $id in unavailableItems: $items');
    final keyId =
        type.substring(0, type.length - 1) + 'Id'; // ví dụ: 'rooms' → 'roomId'

    return items.any((item) {
      final itemId = _cleanId(item[keyId] ?? item['_id']);
      final match = itemId == id.trim();
      print(
          '📌 Item: $item\n🆔 Cleaned ID: $itemId, Input: ${id.trim()}, Match: $match');
      return match;
    });
  }

  String _cleanId(dynamic value) {
    final raw = value?.toString().trim() ?? '';
    final regex = RegExp(r'''ObjectId(['"]?([a-fA-F0-9]{24})['"]?)''');
    final match = regex.firstMatch(raw);
    return match != null ? match.group(2)! : raw;
  }

  void toggleSelection(String uniqueId) {
    setState(() {
      if (!selectedIds.contains(uniqueId)) {
        selectedIds.add(uniqueId);
      } else {
        selectedIds.remove(uniqueId);
      }
    });
  }

  void removeRoom(String id) async {
    if (userId == null) return;
    final success =
        await FavoriteRoomService.removeRoomFromFavorite(userId!, id);
    if (success) {
      setState(() {
        favoriteRooms.removeWhere((r) => r.id == id);
        selectedIds.remove(id);
      });
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text("🗑️ Đã xoá phòng")));
    }
  }

  void removeCabin(String id) async {
    if (userId == null) return;
    final success =
        await FavoriteRoomService.removeCabinFromFavorite(userId!, id);
    if (success) {
      setState(() {
        favoriteCabins.removeWhere((c) => c.id == id);
        selectedIds.remove(id);
      });
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text("🗑️ Đã xoá cabin")));
    }
  }

  void removeCar(String id) async {
    if (userId == null) return;
    final success =
        await FavoriteRoomService.removeCarFromFavorite(userId!, id);
    if (success) {
      setState(() {
        favoriteCars.removeWhere((c) => c.id == id);
        selectedIds.remove(id);
      });
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text("🗑️ Đã xoá xe")));
    }
  }

  void removeFlight(String id) async {
    if (userId == null) return;
    final success =
        await FavoriteRoomService.removeFlightFromFavorite(userId!, id);
    if (success) {
      setState(() {
        favoriteFlights.removeWhere((f) => f.idflight == id);
        selectedIds.remove(id);
      });
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text("🗑️ Đã xoá chuyến bay")));
    }
  }

  void removeTour(String id, String optionId) async {
    if (userId == null) return;
    final success =
        await FavoriteRoomService.removeTourFromFavorite(userId!, id, optionId);
    if (success) {
      setState(() {
        favoriteTours.removeWhere((t) =>
            t.id == id &&
            (t.optionId == optionId || t.selectedOptionId == optionId));
        selectedIds.remove('$id-$optionId');
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("🗑️ Đã xoá tour")),
      );
    }
  }

  void handleCheckout() async {
    try {
      final List<Map<String, dynamic>> selectedItems = [];

      for (var room in favoriteRooms) {
        if (selectedIds.contains(room.id) &&
            !isItemUnavailable('rooms', room.id)) {
          selectedItems.add({
            'id': room.id,
            'type': 'room',
            'hotelId': room.idks,
            'roomType': room.idLp,
            'startDate': room.startDate?.toIso8601String(),
            'endDate': room.ngayTraPhong?.toIso8601String(),
            'services': room.selectedServices ?? [],
            'note': room.note ?? '',
            'totalPrice': room.gia ?? 0,
          });
        }
      }

      for (var car in favoriteCars) {
        if (selectedIds.contains(car.id) &&
            !isItemUnavailable('cars', car.id)) {
          selectedItems.add({
            'id': car.id,
            'type': 'car',
            'Price':car.price,
            'pickupLocation': car.pickupLocation,
            'pickupDate': car.startDate,
            'dropoffDate': car.endDate,
            'numberOfGuests': car.numberOfGuests,
          });
        }
      }

      for (var cabin in favoriteCabins) {
        if (selectedIds.contains(cabin.id) &&
            !isItemUnavailable('cabins', cabin.id)) {
          final scheduleId =
              await FavoriteRoomService.fetchScheduleId(cabin.id);
          selectedItems.add({
            'id': cabin.id,
            'type': 'cabin',
            'scheduleId': scheduleId,
            'numberOfGuests': cabin.capacity,
          });
        }
      }

      for (var flight in favoriteFlights) {
        if (selectedIds.contains(flight.idflight) &&
            !isItemUnavailable('flights', flight.idflight)) {
          selectedItems.add({
            'id': flight.idflight,
            'type': 'flight',
            'flightInfo': {
              'idflight': flight.idflight,
              'airline': flight.airlineName,
              'from': flight.departure,
              'to': flight.destination,
              'price': flight.ticketPrice,
              'selectedSeat': flight.selectedSeat ?? [],
              'selectedSeatDetail': flight.selectedSeatDetail
                      ?.map((seat) => seat.toJson())
                      .toList() ??
                  [],
            }
          });
        }
      }

      for (var tour in favoriteTours) {
        final uniqueId = '${tour.id}-${tour.optionId}';
        if (selectedIds.contains(uniqueId) &&
            !isItemUnavailable('tours', tour.id, tour.optionId)) {
          final optionId = tour.selectedOptionId ?? tour.optionId;
          final quantity = tour.selectedQuantity ?? tour.quantity;
          final adult = tour.adultCount ?? 0;
          final child = tour.childCount ?? 0;
          final totalPrice = (tour.optionPrice ?? 0) * (adult + child * 0.5);

          if (optionId != null && quantity != null && quantity > 0) {
            selectedItems.add({
              'id': tour.id,
              'type': 'tour',
              'tourId': tour.id,
              'optionId': optionId,
              'optionTitle': tour.optionTitle,
              'optionPrice': tour.optionPrice,
              'quantity': quantity,
              'adultCount': adult,
              'childCount': child,
              'price': totalPrice,
            });
          }
        }
      }

      if (selectedItems.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text("Vui lòng chọn ít nhất một mục khả dụng")),
        );
        return;
      }
      print('Selected Items: $selectedItems');

      final data = await FavoriteRoomService.previewCheckout(selectedItems);
      print('API response: $data');
      final result = await Navigator.pushNamed(
        context,
        CheckoutScreen.routeName,
        arguments: {
          'selectedItems': selectedItems,
          'rooms':
              (data['rooms'] as List).map((r) => Room.fromJson(r)).toList(),
          'cars':
              (data['cars'] as List).map((c) => CarItem.fromJson(c)).toList(),
          'cabins':
              (data['cabins'] as List).map((c) => Cabin.fromJson(c)).toList(),
          'flights': (data['flights'] as List)
              .map((f) => FlightModel.fromJson(f))
              .toList(),
          'tours': (data['tours'] as List?)
                  ?.map((t) => TourModel.fromJson(t))
                  .toList() ??
              [],
        },
      );

      if (result != null && result is List) {
        final selectedItems = result as List;

        for (var item in selectedItems) {
          final id = item['id'];
          final type = item['type'];

          switch (type) {
            case 'room':
              await FavoriteRoomService.removeRoomFromFavorite(userId!, id);
              break;
            case 'car':
              await FavoriteRoomService.removeCarFromFavorite(userId!, id);
              break;
            case 'cabin':
              await FavoriteRoomService.removeCabinFromFavorite(userId!, id);
              break;
            case 'flight':
              await FavoriteRoomService.removeFlightFromFavorite(userId!, id);
              break;
            case 'tour':
              final optionId = item['optionId'] ?? '';
              await FavoriteRoomService.removeTourFromFavorite(
                  userId!, id, optionId);
              break;
          }
        }

        await loadFavorites();
        setState(() => selectedIds.clear());

        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text("Đã xoá các mục vừa thanh toán khỏi giỏ hàng")),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: $e')),
      );
    }
  }

  Widget buildRoomCard(Room room) {
    final isSelected = selectedIds.contains(room.id);
    final isUnavailable = isItemUnavailable('rooms', room.id);
    print(
        'Room ID: ${room.id}, Type: ${room.id.runtimeType}, Is Unavailable: $isUnavailable');
    return Opacity(
      opacity: isUnavailable ? 0.5 : 1.0,
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: ListTile(
          leading: Checkbox(
            value: isSelected,
            onChanged: isUnavailable ? null : (_) => toggleSelection(room.id),
          ),
          title: Text("🏨 ${room.tenPhong}"),
          subtitle: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text("Giá: ${room.gia ?? 'N/A'} VND"),
              if (isUnavailable)
                Text(
                  "⚠️ ${unavailableItems['rooms'].firstWhere(
                        (r) =>
                            (r['roomId']?.toString().trim() ??
                                r['_id']?.toString().trim()) ==
                            room.id.trim(),
                        orElse: () => {},
                      )['reason'] ?? 'Phòng đã được đặt'}",
                  style: const TextStyle(color: Colors.red, fontSize: 12),
                ),
            ],
          ),
          trailing: IconButton(
            icon: const Icon(Icons.delete, color: Colors.red),
            onPressed: () => removeRoom(room.id),
          ),
          onTap: () {
            Navigator.pushNamed(
              context,
              RoomDetailScreen.routeName,
              arguments: {
                'room': room,
                'bookedDates': <DateTime>[],
                'hotels': <HotelModel>[],
                'startDate': DateTime.now(),
                'endDate': DateTime.now().add(const Duration(days: 1)),
              },
            );
          },
        ),
      ),
    );
  }

  Widget buildCabinCard(Cabin cabin) {
    final isSelected = selectedIds.contains(cabin.id);
    final isUnavailable = isItemUnavailable('cabins', cabin.id);
    print('Cabin ID: ${cabin.id}, Is Unavailable: $isUnavailable');
    return Opacity(
      opacity: isUnavailable ? 0.5 : 1.0,
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: ListTile(
          leading: Checkbox(
            value: isSelected,
            onChanged: isUnavailable ? null : (_) => toggleSelection(cabin.id),
          ),
          title: Text("🛳️ ${cabin.name}"),
          subtitle: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text("Giá: ${cabin.price ?? 'N/A'} VND"),
              if (isUnavailable)
                Text(
                  "⚠️ ${unavailableItems['cabins'].firstWhere(
                        (c) =>
                            (c['cabinId']?.toString().trim() ??
                                c['_id']?.toString().trim()) ==
                            cabin.id.trim(),
                        orElse: () => {},
                      )['reason'] ?? 'Cabin đã được đặt'}",
                  style: const TextStyle(color: Colors.red, fontSize: 12),
                ),
            ],
          ),
          trailing: IconButton(
            icon: const Icon(Icons.delete, color: Colors.red),
            onPressed: () => removeCabin(cabin.id),
          ),
          onTap: () async {
            final scheduleId =
                await FavoriteRoomService.fetchScheduleId(cabin.id!);
            Navigator.pushNamed(
              context,
              CabinDetailScreen.routeName,
              arguments: {
                'cabin': cabin,
                'scheduleId': scheduleId,
              },
            );
          },
        ),
      ),
    );
  }

  Widget buildCarCard(CarItem car) {
    final isSelected = selectedIds.contains(car.id);
    final isUnavailable = isItemUnavailable('cars', car.id);
    print('Car ID: ${car.id}, Is Unavailable: $isUnavailable');
    return Opacity(
      opacity: isUnavailable ? 0.5 : 1.0,
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: ListTile(
          leading: Checkbox(
            value: isSelected,
            onChanged: isUnavailable ? null : (_) => toggleSelection(car.id),
          ),
          title: Text("🚗 ${car.title}"),
          subtitle: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text("Giá: ${car.price ?? 'N/A'} VND"),
              if (isUnavailable)
                Text(
                  "⚠️ ${unavailableItems['cars'].firstWhere(
                        (c) =>
                            (c['carId']?.toString().trim() ??
                                c['_id']?.toString().trim()) ==
                            car.id.trim(),
                        orElse: () => {},
                      )['reason'] ?? 'Xe đã được đặt'}",
                  style: const TextStyle(color: Colors.red, fontSize: 12),
                ),
            ],
          ),
          trailing: IconButton(
            icon: const Icon(Icons.delete, color: Colors.red),
            onPressed: () => removeCar(car.id),
          ),
          onTap: () async {
            final availability = await CarService.fetchCarAvailability(car.id);
            Navigator.pushNamed(
              context,
              CarDetailScreen.routeName,
              arguments: {
                'car': car,
                'startDate': availability['startDate'],
                'endDate': availability['endDate'],
                'pickupLocation': car.pickupLocation,
                'numberOfGuests': car.numberOfGuests,
              },
            );
          },
        ),
      ),
    );
  }

  Widget buildFlightCard(FlightModel flight) {
    final isSelected = selectedIds.contains(flight.idflight);
    final isUnavailable = isItemUnavailable('flights', flight.idflight);
    print('Flight ID: ${flight.idflight}, Is Unavailable: $isUnavailable');
    final seats = flight.selectedSeatDetail;

    print("Building Card for: ${flight.idflight}");
    print(
        "Ghế nhận được: ${seats?.map((s) => s.seatNumber).toList() ?? 'null'}");

    return Opacity(
      opacity: isUnavailable ? 0.5 : 1.0,
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        elevation: 3,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Checkbox(
                    value: isSelected,
                    onChanged: isUnavailable
                        ? null
                        : (_) => toggleSelection(flight.idflight),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text("✈️ ${flight.airlineName}",
                            style: const TextStyle(
                                fontSize: 16, fontWeight: FontWeight.bold)),
                        Text("${flight.departure} → ${flight.destination}",
                            style: const TextStyle(color: Colors.grey)),
                        if (isUnavailable)
                          Text(
                            "⚠️ ${unavailableItems['flights'].firstWhere(
                                  (f) =>
                                      (f['flightId']?.toString().trim() ??
                                          f['_id']?.toString().trim()) ==
                                      flight.idflight.trim(),
                                  orElse: () => {},
                                )['reason'] ?? 'Chuyến bay đã được đặt'}",
                            style: const TextStyle(
                                color: Colors.red, fontSize: 12),
                          ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.delete, color: Colors.red),
                    onPressed: () => removeFlight(flight.idflight),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (seats != null && seats.isNotEmpty) ...[
                const Text(
                  "🪑 Ghế đã chọn:",
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 4),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: seats.map((seat) {
                    return Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.grey[100],
                        border: Border.all(color: Colors.blueAccent),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.event_seat,
                              size: 18, color: Colors.blue),
                          const SizedBox(width: 4),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(seat.seatNumber,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.bold)),
                              Text(
                                  "${seat.seatClass} - ${seat.price ?? 'N/A'} VNĐ",
                                  style: const TextStyle(fontSize: 12)),
                            ],
                          ),
                          const SizedBox(width: 8),
                          GestureDetector(
                            onTap: isUnavailable
                                ? null
                                : () async {
                                    final success =
                                        await FavoriteRoomService.removeSeat(
                                      userId!,
                                      flight.idflight,
                                      seat.seatNumber,
                                    );
                                    if (success) {
                                      setState(() {
                                        flight.selectedSeat
                                            ?.remove(seat.seatNumber);
                                        flight.selectedSeatDetail?.removeWhere(
                                            (s) =>
                                                s.seatNumber ==
                                                seat.seatNumber);
                                      });
                                    }
                                  },
                            child: const Icon(Icons.close,
                                color: Colors.red, size: 16),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                )
              ] else
                const Text("🪑 Chưa chọn ghế nào"),
            ],
          ),
        ),
      ),
    );
  }

Widget buildTourCard(TourModel tour) {
  final uniqueId = '${tour.id}-${tour.optionId}';
  final isSelected = selectedIds.contains(uniqueId);
  final isUnavailable = isItemUnavailable('tours', tour.id, tour.optionId);
  print(
      'Tour ID: ${tour.id}, Option ID: ${tour.optionId}, Is Unavailable: $isUnavailable');

  print('[TourCard Render]');
  print('TourName     : ${tour.tourName}');
  print('TourID       : ${tour.id}');
  print('OptionID     : ${tour.optionId}');
  print('OptionTitle  : ${tour.optionTitle}');
  print('Quantity     : ${tour.selectedQuantity}');
  print('OptionPrice  : ${tour.optionPrice}');
  print('Total Price  : ${tour.price}');

  return Opacity(
    opacity: isUnavailable ? 0.5 : 1.0,
    child: Card(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      elevation: 4,
      child: ListTile(
        leading: Checkbox(
          value: isSelected,
          onChanged: isUnavailable ? null : (_) => toggleSelection(uniqueId),
        ),
        title: Text(
          "🗺️ ${tour.tourName}",
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text("📌 Tuỳ chọn: ${tour.optionTitle ?? 'N/A'}"),
            if (tour.selectedQuantity != null)
              Text("👥 Số lượng: ${tour.selectedQuantity}"),
            if (tour.optionPrice != null)
              Text("💵 Giá mỗi người: ${tour.optionPrice} VND"),
            Text("💰 Tổng giá: ${tour.price ?? 'N/A'} VND"),
            if (isUnavailable)
              Text(
                "⚠️ ${unavailableItems['tours'].firstWhere(
                      (t) =>
                          (t['tourId']?.toString().trim() ??
                                  t['_id']?.toString().trim()) ==
                              tour.id.trim() &&
                          (t['optionId']?.toString().trim() ?? '') ==
                              (tour.optionId?.trim() ?? ''),
                      orElse: () => {},
                    )['reason'] ?? 'Tour đã được đặt'}",
                style: const TextStyle(color: Colors.red, fontSize: 12),
              ),
          ],
        ),
        trailing: IconButton(
          icon: const Icon(Icons.delete, color: Colors.red),
          onPressed: () => removeTour(
              tour.id, tour.selectedOptionId ?? tour.optionId ?? ''),
        ),
        onTap: () {
          Navigator.pushNamed(
            context,
            '/bookingTour',
            arguments: {
              'tour': tour, // Truyền instance của TourModel
              'selectedOption': {
                '_id': tour.optionId ?? '',
                'price': tour.optionPrice,
                'title': tour.optionTitle,
              }, // Truyền selectedOption dưới dạng Map
            },
          );
        },
      ),
    ),
  );
}
  @override
  Widget build(BuildContext context) {
    final hasFavorites = favoriteRooms.isNotEmpty ||
        favoriteCabins.isNotEmpty ||
        favoriteCars.isNotEmpty ||
        favoriteFlights.isNotEmpty ||
        favoriteTours.isNotEmpty;

    return Scaffold(
      appBar: AppBar(
        title: const Text("Danh sách giỏ hàng"),
        backgroundColor: Colors.pinkAccent,
      ),
      body: isLoading
          ? const Center(child: CircularProgressIndicator())
          : !hasFavorites
              ? const Center(child: Text("🫥 Bạn chưa có mục nào yêu thích"))
              : ListView(
                  children: [
                    if (favoriteRooms.isNotEmpty) ...[
                      const Padding(
                        padding: EdgeInsets.all(12.0),
                        child: Text(
                          "Phòng khách sạn",
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                      ...favoriteRooms.map(buildRoomCard),
                    ],
                    if (favoriteCabins.isNotEmpty) ...[
                      const Padding(
                        padding: EdgeInsets.all(12.0),
                        child: Text(
                          "Cabin du thuyền",
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                      ...favoriteCabins.map(buildCabinCard),
                    ],
                    if (favoriteCars.isNotEmpty) ...[
                      const Padding(
                        padding: EdgeInsets.all(12.0),
                        child: Text(
                          "Xe du lịch",
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                      ...favoriteCars.map(buildCarCard),
                    ],
                    if (favoriteFlights.isNotEmpty) ...[
                      const Padding(
                        padding: EdgeInsets.all(12.0),
                        child: Text(
                          "Chuyến bay",
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                      ...favoriteFlights.map(buildFlightCard),
                    ],
                    if (favoriteTours.isNotEmpty) ...[
                      const Padding(
                        padding: EdgeInsets.all(12.0),
                        child: Text(
                          "Tour du lịch",
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                      ...favoriteTours.map(buildTourCard),
                    ],
                  ],
                ),
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (selectedIds.isNotEmpty)
            Padding(
              padding:
                  const EdgeInsets.symmetric(vertical: 8.0, horizontal: 16),
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.pinkAccent,
                  minimumSize: const Size.fromHeight(45),
                ),
                icon: const Icon(Icons.payment),
                label: Text("Thanh toán ${selectedIds.length} mục"),
                onPressed: handleCheckout,
              ),
            ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
      onPressed: () {
        Navigator.pushNamed(context, HomeScreen.routeName);
      },
      backgroundColor: Colors.pinkAccent,
      child: const Icon(Icons.home),
    ),
  );
    
  }
}
