import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/Data/model/Yatch_model.dart';
import 'package:travel_app/Data/model/bookingDetails_model.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/representation/screen/BookingCar_screen.dart';
import 'package:travel_app/representation/screen/BookingTour_screen.dart';
import 'package:travel_app/representation/screen/CabinDetail_Screen.dart';
import 'package:travel_app/representation/screen/Checkout_screen.dart';
import 'package:travel_app/representation/screen/CombinedHotelBooking_Screen.dart';
import 'package:travel_app/representation/screen/CustomerInformation_Flight_Screen.dart';
import 'package:travel_app/representation/screen/CustomerInformation_Screen.dart';
import 'package:travel_app/representation/screen/bookingCarHis_screen.dart';
import 'package:travel_app/representation/screen/booking_tour_his_screen.dart';
import 'package:travel_app/representation/screen/cabin_booking_screen.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';
import 'package:travel_app/representation/screen/PaymentTour_screen.dart';
import 'package:travel_app/representation/screen/Payment_screen.dart';
import 'package:travel_app/representation/screen/SamtenHills_screen.dart';
import 'package:travel_app/representation/screen/TourList_screen.dart';
import 'package:travel_app/representation/screen/bookingCabin_screen.dart';
import 'package:travel_app/representation/screen/car_detail_screen.dart';
import 'package:travel_app/representation/screen/cruiseDetail_screen.dart';
import 'package:travel_app/representation/screen/cruiseSelectio_screen.dart';
import 'package:travel_app/representation/screen/cruise_Screen.dart';
import 'package:travel_app/representation/screen/flight_search_screen.dart';
import 'package:travel_app/representation/screen/PassengerInfo_screen.dart';
import 'package:travel_app/representation/screen/Select_Destination_screen.dart';
import 'package:travel_app/representation/screen/account_screen.dart';
import 'package:travel_app/representation/screen/home_screen.dart';
import 'package:travel_app/representation/screen/login_screen.dart';
import 'package:travel_app/representation/screen/register_screen.dart';
import 'package:travel_app/representation/screen/room_detail_screen.dart';
import 'package:travel_app/representation/screen/select_room_screen.dart';
import 'package:travel_app/representation/screen/splash_screen.dart';
import 'package:travel_app/representation/screen/intro_screen.dart';
import 'package:travel_app/representation/screen/main_app.dart';
import 'package:travel_app/representation/screen/hotel_screen.dart';
import 'package:travel_app/representation/screen/hotel_booking_screen.dart';
import 'package:travel_app/representation/screen/select_date_screen.dart';
import 'package:travel_app/representation/screen/guest_and_room_booking.dart';
import 'package:travel_app/representation/screen/select_flight_screen.dart';
import 'package:travel_app/representation/screen/Flights_detail_screen.dart';
import 'package:travel_app/representation/screen/hotel_detail_screen.dart';
import 'package:travel_app/representation/screen/CustomerInfo_screen.dart';
import 'package:travel_app/representation/screen/booking_screen.dart';
import 'package:travel_app/representation/screen/select_return_flight_screen.dart';
import 'package:travel_app/representation/screen/Profile_screen.dart';
import 'package:travel_app/representation/screen/flight_booking_screen.dart';
import 'package:travel_app/representation/screen/CarRental_screen.dart';

final Map<String, WidgetBuilder> routes = {
  SplashScreen.routeName: (context) => const SplashScreen(),
  IntroScreen.routeName: (context) => const IntroScreen(),
  MainApp.routeName: (context) => const MainApp(),
  HotelScreen.routeName: (context) => HotelScreen(),
  HotelBookingScreen.routeName: (context) => const HotelBookingScreen(),
  SelectDateScreen.routeName: (context) => SelectDateScreen(),
  SelectDestinationScreen.routeName: (context) => SelectDestinationScreen(),
  GuestAndRoomBookingScreen.routeName: (context) => GuestAndRoomBookingScreen(),
  FlightSearchScreen.routeName: (context) => FlightSearchScreen(),
  CustomerInfoScreen.routeName: (context) => CustomerInfoScreen(),
  LoginScreen.routeName: (context) => LoginScreen(),
  RegisterScreen.routeName: (context) => RegisterScreen(),
  HomeScreen.routeName: (context) => HomeScreen(),
  AccountScreen.routeName: (context) => AccountScreen(),
  CustomerInformation.routeName: (context) => const CustomerInformation(),
  PassengerInfoScreen.routeName: (context) => PassengerInfoScreen(),
  ProfileScreen.routeName: (context) => ProfileScreen(),
  CruiseScreen.routeName: (context) => const CruiseScreen(),
  CruiseSelectionScreen.routeName: (context) => CruiseSelectionScreen(),
  BookingCabinScreen.routeName: (context) => const BookingCabinScreen(),
  CombinedHotelBookingScreen.routeName: (context) =>
      CombinedHotelBookingScreen(),
  CarRentalScreen.routeName: (context) => CarRentalScreen(),
  BookingCarScreen.routeName: (context) => BookingCarScreen(),
  SamtenHillsScreen.routeName: (context) => SamtenHillsScreen(),
  TourListScreen.routeName: (context) => TourListScreen(),
  BookingTourScreen.routeName: (context) => BookingTourScreen(),
};

Route<dynamic>? generateRoutes(RouteSettings settings) {
  switch (settings.name) {
    case RoomDetailScreen.routeName:
      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        return MaterialPageRoute(
          builder: (_) => RoomDetailScreen(
            room: args['room'] as Room,
            bookedDates: args['bookedDates'] as List<DateTime>,
            hotels: args['hotels'] as List<HotelModel>,
            startDate: args['startDate'] as DateTime,
            endDate: args['endDate'] as DateTime,
          ),
        );
      }

    case HotelDetailScreen.routeName:
      final args = settings.arguments as Map<String, dynamic>;
      return MaterialPageRoute(
        builder: (_) => HotelDetailScreen(
          hotelModel: args['hotelModel'],
          startDate: args['startDate'],
          endDate: args['endDate'],
        ),
      );
    case SelectReturnFlightScreen.routeName:
      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        if (args['returnFlights'] is List<FlightModel> &&
            args['originalFlight'] is FlightModel) {
          return MaterialPageRoute(
            builder: (_) => SelectReturnFlightScreen(
              returnFlights: args['returnFlights'] as List<FlightModel>,
              originalFlight: args['originalFlight'] as FlightModel,
            ),
          );
        }
      }
      return _errorRoute(); // Add this fallback
    case FlightsDetailScreen.routeName:
      if (settings.arguments is FlightModel) {
        final args = settings.arguments as FlightModel;
        return MaterialPageRoute(
          builder: (_) => FlightsDetailScreen(
            flightModel: args,
          ),
        );
      }
      // Nếu không đúng kiểu, có thể trả về màn hình lỗi hoặc null
      return _errorRoute(); // hoặc return null nếu bạn muốn bỏ qua

    case SelectFlightScreen.routeName:
      final args = settings.arguments as Map<String, dynamic>;
      return MaterialPageRoute(
        builder: (_) => SelectFlightScreen(
          departure: args['departure'],
          destinations: args['destinations'],
          departureDate: args['departureDate'],
        ),
      );

    case CustomerinformationFlightScreen.routeName:
      final booking = settings.arguments as BookingDetails;
      return MaterialPageRoute(
        builder: (_) => CustomerinformationFlightScreen(
          bookingDetails: booking,
        ),
      );

    case SelectRoomScreen.routeName:
      final args = settings.arguments as Map<String, dynamic>;
      return MaterialPageRoute(
        builder: (_) => SelectRoomScreen(
          hotelId: args['hotelId'],
          startDate: args['startDate'],
          endDate: args['endDate'],
        ),
      );

    case BookingScreen.routeName:
      final token = settings.arguments as String;
      return MaterialPageRoute(
        builder: (_) => BookingScreen(token: token),
      );

    case FlightBookingScreen.routeName:
      final token = settings.arguments as String;
      return MaterialPageRoute(
        builder: (_) => BookingScreen(token: token),
      );

    case BookingCabinHisScreen.routeName:
      final token = settings.arguments as String;
      return MaterialPageRoute(
        builder: (_) => BookingCabinHisScreen(token: token),
      );

    case BookingTourHisScreen.routeName:
      final token = settings.arguments as String;
      return MaterialPageRoute(
        builder: (_) => BookingTourHisScreen(token: token),
      );

      case BookingCarHisScreen.routeName:
      final token = settings.arguments as String;
      return MaterialPageRoute(
        builder: (_) => BookingCarHisScreen(token: token),
      );

    case CruiseDetailScreen.routeName:
      final args = settings.arguments;
      if (args is Map<String, dynamic> &&
          args.containsKey('cruise') &&
          args.containsKey('selectedDate')) {
        return MaterialPageRoute(
          builder: (_) => const CruiseDetailScreen(),
          settings: RouteSettings(arguments: args),
        );
      }

    case CartScreen.routeName:
      if (settings.arguments is String) {
        final token = settings.arguments as String;
        return MaterialPageRoute(
          builder: (_) => CartScreen(token: token),
        );
      }

      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        final token = args['token'] as String;

        return MaterialPageRoute(
          builder: (_) => CartScreen(token: token),
        );
      }

    case CabinDetailScreen.routeName:
      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        if (args['cabin'] is Cabin && args['scheduleId'] is String) {
          return MaterialPageRoute(
            builder: (_) => CabinDetailScreen(
              cabin: args['cabin'] as Cabin,
              scheduleId: args['scheduleId'] as String,
            ),
          );
        }
      }

    case CarDetailScreen.routeName:
      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        if (args['car'] is CarItem &&
            args['startDate'] is DateTime &&
            args['endDate'] is DateTime &&
            args['pickupLocation'] is String &&
            args['numberOfGuests'] is int) {
          return MaterialPageRoute(
            builder: (_) => const CarDetailScreen(),
            settings: settings,
          );
        }
      }
      return _errorRoute(); // hiện lỗi

    case CheckoutScreen.routeName:
      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        if (args['selectedItems'] is List &&
            args['rooms'] is List<Room> &&
            args['cars'] is List<CarItem> &&
            args['cabins'] is List<Cabin> &&
            args['flights'] is List<FlightModel>) {
          return MaterialPageRoute(
            builder: (_) => CheckoutScreen(
              selectedItems:
                  List<Map<String, dynamic>>.from(args['selectedItems']),
              rooms: args['rooms'] as List<Room>,
              cars: args['cars'] as List<CarItem>,
              cabins: args['cabins'] as List<Cabin>,
              flights: args['flights'] as List<FlightModel>,
              tours: args['tours'] as List<TourModel>,
            ),
          );
        }
      }
    case PaymentTourScreen.routeName:
      if (settings.arguments is Map<String, dynamic>) {
        final args = settings.arguments as Map<String, dynamic>;
        if (args.containsKey('tour') &&
            args.containsKey('option') &&
            args.containsKey('adultCount') &&
            args.containsKey('childCount')) {
          return MaterialPageRoute(
            builder: (_) => PaymentTourScreen(
              tour: args['tour'],
              option: args['option'],
              adultCount: args['adultCount'],
              childCount: args['childCount'],
            ),
          );
        }
      }

      return MaterialPageRoute(
        builder: (_) => const Scaffold(
          body: Center(child: Text('Lỗi: Dữ liệu không hợp lệ')),
        ),
      );
    default:
      return MaterialPageRoute(
        builder: (_) => Scaffold(
          body: Center(
            child: Text('No route defined for ${settings.name}'),
          ),
        ),
      );
  }
}

Route<dynamic> _errorRoute() {
  return MaterialPageRoute(
    builder: (_) => Scaffold(
      appBar: AppBar(title: Text('Lỗi')),
      body: Center(child: Text('Dữ liệu chuyến bay không hợp lệ.')),
    ),
  );
}
