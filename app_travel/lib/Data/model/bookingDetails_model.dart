import 'package:travel_app/Data/model/Invoice_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/passenger_model.dart';

class BookingDetails {
  final String id;
  final List<KhachHangModel> passengers;
  final FlightModel flightModel;
  final FlightModel? returnFlightModel;
  final Invoice invoice;
  final int totalPrice;
  final List<String> selectedSeat;

  BookingDetails({
    required this.id,
    required this.passengers,
    required this.flightModel,
    this.returnFlightModel,
    required this.invoice,
    required this.totalPrice,
    required this.selectedSeat,
  });

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'passengers': passengers.map((e) => e.toJson()).toList(),
      'flightModel': flightModel.toJson(),
      'returnFlightModel': returnFlightModel?.toJson(),
      'invoice': invoice.toJson(),
      'totalPrice': totalPrice,
      'selectedSeat': selectedSeat,
    };
  }

  factory BookingDetails.fromJson(Map<String, dynamic> json) {
    return BookingDetails(
      id: json['id'],
      passengers: List<KhachHangModel>.from(
        json['passengers'].map((x) => KhachHangModel.fromJson(x)),
      ),
      flightModel: FlightModel.fromJson(json['flightModel']),
      returnFlightModel: json['returnFlightModel'] != null
          ? FlightModel.fromJson(json['returnFlightModel'])
          : null,
      invoice: Invoice.fromJson(json['invoice']),
      totalPrice: json['totalPrice'],
      selectedSeat: List<String>.from(json['selectedSeat']),
    );
  }
}
