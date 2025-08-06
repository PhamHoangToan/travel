import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/Data/model/tour_model.dart';

class FavoriteResponse {
  final List<Room> rooms;
  final List<Cabin> cabins;
  final List<CarItem> cars;
  final List<FlightModel> flights;
  final List<TourModel> tours;

  FavoriteResponse({
    required this.rooms,
    required this.cabins,
    required this.cars,
    required this.flights,
    required this.tours,
  });

  factory FavoriteResponse.fromJson(Map<String, dynamic> json) {
    return FavoriteResponse(
      rooms: (json['rooms'] as List? ?? []).map((r) => Room.fromJson(r)).toList(),
      cabins: (json['cabins'] as List? ?? []).map((c) => Cabin.fromJson(c)).toList(),
      cars: (json['cars'] as List? ?? []).map((c) => CarItem.fromJson(c)).toList(),
      flights: (json['flights'] as List? ?? []).map((f) => FlightModel.fromJson(f)).toList(),
      tours: (json['tours'] as List? ?? []).map((t) => TourModel.fromJson(t)).toList(),
    );
  }
}
