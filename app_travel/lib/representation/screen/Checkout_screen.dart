import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/Data/model/passenger_model.dart';
import 'package:travel_app/Data/model/promo_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/config.dart';
import 'package:flutter/foundation.dart';
import 'package:travel_app/representation/screen/MoMoCheckoutPayment_screen.dart';
import 'package:travel_app/representation/screen/VNP_checkoutPayment_screen.dart';
import 'package:uuid/uuid.dart';
import 'dart:async';

class CheckoutScreen extends StatefulWidget {
  static const String routeName = '/checkout_screen';

  final List<Map<String, dynamic>> selectedItems;
  final List<Room> rooms;
  final List<CarItem> cars;
  final List<Cabin> cabins;
  final List<FlightModel> flights;
  final List<TourModel> tours;

  const CheckoutScreen({
    Key? key,
    required this.selectedItems,
    required this.rooms,
    required this.cars,
    required this.cabins,
    required this.flights,
    required this.tours,
  }) : super(key: key);

  @override
  _CheckoutScreenState createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  KhachHangModel? passenger;
  bool isLoadingPassenger = true;
  String? selectedPaymentMethod;
  final TextEditingController _promoCodeController = TextEditingController();
  List<PromoModel> availablePromos = [];
  PromoModel? selectedPromo;
  String promoMessage = '';
  double discountAmount = 0;
  Map<String, PromoModel?> itemPromos = {};
  bool isApplyingPromo = false;
  bool isConfirming = false;

  final paymentMethods = [
    {'method': 'Tiền mặt', 'icon': Icons.money, 'color': Colors.green},
    {'method': 'VNPay', 'icon': Icons.credit_card, 'color': Colors.blue},
    {'method': 'MoMo', 'icon': Icons.payment, 'color': Colors.purple},
  ];
  late Future<double> _discountedTotalFuture;
  @override
  void initState() {
    super.initState();
    _fetchCurrentPassenger();
    _fetchAvailablePromos();
    _discountedTotalFuture = calculateTotalPriceWithDiscount();
  }

  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  Future<String?> _getUserEmail() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('userEmail');
  }

  Future<void> _fetchCurrentPassenger() async {
    setState(() => isLoadingPassenger = true);
    try {
      final token = await _getToken();
      if (token == null) {
        Navigator.pushNamed(context, '/login_screen');
        return;
      }

      final response = await http.get(
        Uri.parse('${Config.apiURL}/user/profile'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(
        const Duration(seconds: 30),
        onTimeout: () => throw TimeoutException(
            'Yêu cầu tải thông tin khách hàng hết thời gian'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        setState(() {
          passenger = KhachHangModel.fromJson(data);
        });
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể tải thông tin khách hàng')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi tải thông tin khách hàng: $e')),
      );
    } finally {
      setState(() => isLoadingPassenger = false);
    }
  }

  Future<PromoModel?> fetchKhuyenMai(String type, String id) async {
    try {
      final uri = Uri.parse('${Config.apiURL}/khuyenmai/$type?id=$id');
      final response = await http.get(uri).timeout(
            const Duration(seconds: 15),
            onTimeout: () =>
                throw TimeoutException('Yêu cầu lấy khuyến mãi hết thời gian'),
          );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data is List && data.isNotEmpty) {
          for (var item in data) {
            if (item is Map<String, dynamic> && item['phanTramGiam'] != null) {
              return PromoModel.fromJson(item);
            }
          }
          debugPrint(
              'No valid promotions found in the list for $type with id: $id');
        } else if (data is Map<String, dynamic> &&
            data['phanTramGiam'] != null) {
          return PromoModel.fromJson(data);
        }
        debugPrint('Invalid promotion data for $type with id: $id');
      } else {
        debugPrint(
            'Failed to fetch promotion for $type with id: $id, status: ${response.statusCode}');
      }
    } catch (e) {
      debugPrint('Error fetching promotion for $type with id: $id: $e');
    }
    return null;
  }

  Future<void> _fetchAvailablePromos() async {
    for (var item in widget.selectedItems) {
      final String id = item['id'];
      final String type = item['type'];
      PromoModel? promo;

      // Hotel room
      final room = widget.rooms
          .firstWhere((r) => r.id == id, orElse: () => Room.empty());
      if (room.id.isNotEmpty) {
        promo = await fetchKhuyenMai('adminHotel', room.idks);
        if (promo != null) {
          setState(() {
            itemPromos[id] = promo;
            if (!availablePromos
                .any((p) => p.tenKhuyenMai == promo!.tenKhuyenMai)) {
              availablePromos.add(promo!);
            }
          });
        }
        continue;
      }

      // Car
      final car = widget.cars
          .firstWhere((c) => c.id == id, orElse: () => CarItem.empty());
      if (car.id.isNotEmpty) {
        promo = await fetchKhuyenMai('adminAgency', car.provider);
        if (promo != null) {
          setState(() {
            itemPromos[id] = promo;
            if (!availablePromos
                .any((p) => p.tenKhuyenMai == promo!.tenKhuyenMai)) {
              availablePromos.add(promo!);
            }
          });
        }
        continue;
      }

      // Cabin
      final cabin = widget.cabins
          .firstWhere((c) => c.id == id, orElse: () => Cabin.empty());
      if (cabin.id.isNotEmpty) {
        promo = await fetchKhuyenMai('adminYacht', cabin.yachtId);
        if (promo != null) {
          setState(() {
            itemPromos[id] = promo;
            if (!availablePromos
                .any((p) => p.tenKhuyenMai == promo!.tenKhuyenMai)) {
              availablePromos.add(promo!);
            }
          });
        }
        continue;
      }

      // Flight
      final flight = widget.flights.firstWhere((f) => f.idflight == id,
          orElse: () => FlightModel.empty());
      if (flight.idflight.isNotEmpty) {
        promo = await fetchKhuyenMai('admin', '');
        if (promo != null) {
          setState(() {
            itemPromos[id] = promo;
            if (!availablePromos
                .any((p) => p.tenKhuyenMai == promo!.tenKhuyenMai)) {
              availablePromos.add(promo!);
            }
          });
        }
      }
    }
  }

  Future<void> _applyPromoCode() async {
    final code = _promoCodeController.text.trim();
    if (code.isEmpty) {
      setState(() {
        promoMessage = 'Vui lòng nhập mã khuyến mãi';
      });
      return;
    }

    setState(() => isApplyingPromo = true);
    try {
      final response = await http
          .get(
            Uri.parse('${Config.apiURL}/khuyenmai/verify?code=$code'),
          )
          .timeout(
            const Duration(seconds: 15),
            onTimeout: () => throw TimeoutException(
                'Yêu cầu kiểm tra mã khuyến mãi hết thời gian'),
          );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final promo = PromoModel.fromJson(data);
        setState(() {
          selectedPromo = promo;
          promoMessage = 'Áp dụng mã khuyến mãi thành công!';
          if (!availablePromos
              .any((p) => p.tenKhuyenMai == promo.tenKhuyenMai)) {
            availablePromos.add(promo);
          }
        });
        await _discountedTotalFuture;
      } else {
        setState(() {
          promoMessage = 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn';
          selectedPromo = null;
          discountAmount = 0;
        });
      }
    } catch (e) {
      setState(() {
        promoMessage = 'Lỗi khi áp dụng mã: $e';
        selectedPromo = null;
        discountAmount = 0;
      });
    } finally {
      setState(() => isApplyingPromo = false);
    }
  }

  Future<double> calculateTotalPriceWithDiscount() async {
    double total = 0;

    for (var item in widget.selectedItems) {
      final id = item['id'];
      final type = item['type'];
      double originalPrice = 0;
      double discountedPrice = 0;
      int discountPercent = 0;

      switch (type) {
        case 'room':
          final room = widget.rooms
              .firstWhere((r) => r.id == id, orElse: () => Room.empty());
          if (room.id.isEmpty) continue;

          final discount =
              itemPromos[id] ?? await fetchKhuyenMai('adminHotel', room.idks);
          discountPercent = discount?.phanTramGiam ?? 0;
          originalPrice = room.gia;
          discountedPrice = originalPrice * (1 - discountPercent / 100);
          break;

        case 'car':
          final car = widget.cars
              .firstWhere((c) => c.id == id, orElse: () => CarItem.empty());
          if (car.id.isEmpty) continue;

          final discount = itemPromos[id] ??
              await fetchKhuyenMai('adminAgency', car.provider);
          discountPercent = discount?.phanTramGiam ?? 0;
          originalPrice = car.price;
          discountedPrice = originalPrice * (1 - discountPercent / 100);
          break;

        case 'cabin':
          final cabin = widget.cabins
              .firstWhere((c) => c.id == id, orElse: () => Cabin.empty());
          if (cabin.id.isEmpty) continue;

          final discount = itemPromos[id] ??
              await fetchKhuyenMai('adminYacht', cabin.yachtId);
          discountPercent = discount?.phanTramGiam ?? 0;
          final guests = item['numberOfGuests'] ?? 1;
          originalPrice = cabin.price * guests;
          discountedPrice = originalPrice * (1 - discountPercent / 100);
          break;

        case 'flight':
          final flight = widget.flights.firstWhere((f) => f.idflight == id,
              orElse: () => FlightModel.empty());
          if (flight.idflight.isEmpty) continue;

          final discount = itemPromos[id] ?? await fetchKhuyenMai('admin', '');
          discountPercent = discount?.phanTramGiam ?? 0;
          originalPrice = flight.ticketPrice;
          discountedPrice = originalPrice * (1 - discountPercent / 100);
          break;

        case 'tour':
          // ✅ Không tính lại, giữ nguyên giá từ giỏ hàng
          originalPrice = item['price'] ?? 0.0;
          discountedPrice =
              originalPrice; // Không áp dụng KM nếu không có selectedPromo

          item['originalPrice'] = originalPrice;
          item['totalPrice'] = discountedPrice;
          item['discountPercentage'] = 0;
          total += discountedPrice;
          continue;
      }

      item['originalPrice'] = originalPrice;
      item['totalPrice'] = discountedPrice;
      item['discountPercentage'] = discountPercent;

      if (originalPrice > 0) total += discountedPrice;
    }

    // ✅ Áp dụng mã giảm giá toàn đơn (nếu có)
    if (selectedPromo != null) {
      total *= (1 - selectedPromo!.phanTramGiam / 100);
    }

    final originalPrice = await calculateTotalPrice();
    setState(() {
      discountAmount = originalPrice - total;
      print('✅ Giá gốc: $originalPrice');
      print('✅ Giá sau giảm: $total');
      print('🔻 Số tiền giảm: $discountAmount');
    });

    return total;
  }

  Future<double> calculateTotalPrice() async {
    double total = 0;

    final uniqueItems = {
      for (var item in widget.selectedItems)
        '${item['id']}_${item['type']}': item
    }.values.toList();

    for (var item in uniqueItems) {
      final id = item['id'];
      final type = item['type'];

      switch (type) {
        case 'room':
          final room = widget.rooms
              .firstWhere((r) => r.id == id, orElse: () => Room.empty());
          if (room.id.isNotEmpty) total += room.gia;
          break;

        case 'car':
          final car = widget.cars
              .firstWhere((c) => c.id == id, orElse: () => CarItem.empty());
          if (car.id.isNotEmpty) total += car.price;
          break;

        case 'cabin':
          final cabin = widget.cabins
              .firstWhere((c) => c.id == id, orElse: () => Cabin.empty());
          if (cabin.id.isNotEmpty) {
            final guests = item['numberOfGuests'] ?? 1;
            total += cabin.price * guests;
          }
          break;

        case 'flight':
          print(
              '📋 Danh sách widget.flights: ${widget.flights.map((f) => f.idflight).toList()}');

          final flight = widget.flights.firstWhere((f) => f.idflight == id,
              orElse: () => FlightModel.empty());
          if (flight.idflight.isNotEmpty) total += flight.ticketPrice;
          break;

        case 'tour':
          // Giữ nguyên giá đã truyền từ cart
          total += item['price'] ?? 0.0;
          break;

        default:
          print(' Unknown type: $type');
      }
    }

    return total;
  }

  Future<void> _confirmCheckout() async {
    if (selectedPaymentMethod == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng chọn phương thức thanh toán')),
      );
      return;
    }

    if (widget.selectedItems.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng chọn ít nhất một sản phẩm')),
      );
      return;
    }

    setState(() => isConfirming = true);
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (_) => const Center(child: CircularProgressIndicator()),
    );

    try {
      final token = await _getToken();
      if (token == null) {
        Navigator.pop(context);
        Navigator.pushNamed(context, '/login_screen');
        return;
      }

      final userEmail = await _getUserEmail();
      if (userEmail == null) {
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Không tìm thấy email. Vui lòng đăng nhập lại')),
        );
        Navigator.pushNamed(context, '/login_screen');
        return;
      }

      final orderId = const Uuid().v4();
      final originalTotal = await calculateTotalPrice();
      final discountedTotal = await _discountedTotalFuture;

      print('Giá gốc: $originalTotal');
      print('Giá sau giảm: $discountedTotal');

      // Gửi đơn hàng trước
      for (final item in widget.selectedItems) {
        final type = item['type'];
        final itemId = item['id'];

        Uri url;
        Map<String, dynamic> body;

        switch (type) {
          case 'room':
            url = Uri.parse('${Config.apiURL}/don-dat-phong');
            body = {
              'orderId': orderId,
              'userId': passenger?.id,
              'hotelId': item['hotelId'],
              'roomId': itemId,
              'roomType': item['roomType'],
              'startDate': item['startDate'],
              'endDate': item['endDate'],
              'totalPrice': item['totalPrice'],
              'paymentMethod': selectedPaymentMethod,
              'paymentStatus': 'unpaid',
              'paymentDeadline': item['paymentDeadline'],
              'services': item['services'],
              'chuthich': item['note'] ?? '',
            };
            break;

          case 'cabin':
            final originalPrice = item['originalPrice'];
            final totalPrice = item['totalPrice'];
            final discountPercentage = item['discountPercentage'];

            final numberOfGuests = item['numberOfGuests'] ?? 1;

            url = Uri.parse('${Config.apiURL}/datveCabin');
            body = {
              'cabinId': itemId,
              'scheduleId': item['scheduleId'],
              'userId': passenger?.id,
              'numberOfGuests': numberOfGuests,
              'originalPrice': originalPrice,
              'totalPrice': totalPrice,
              // 🔧 Chuyển % về dạng hệ số
              'discountPercentage': discountPercentage != null
                  ? (discountPercentage is int
                      ? discountPercentage / 100
                      : discountPercentage)
                  : 0,
              'specialRequest': item['note'] ?? '',
              'promoCode': (discountPercentage ?? 0) > 0
                  ? selectedPromo?.tenKhuyenMai
                  : null,
              'paymentMethod': selectedPaymentMethod,
            };
            break;

          case 'car':
            url = Uri.parse('${Config.apiURL}/carBooking/create');

            final double originalPrice = item['originalPrice'] ?? 0;
            final double totalPrice = item['totalPrice'] ?? 0;
            final discountPercentageRaw = item['discountPercentage'];

            double discountPercentage = 0;

            //  Chuyển % về hệ số (0.2 nếu là 20)
            if (discountPercentageRaw != null) {
              if (discountPercentageRaw is int) {
                discountPercentage = discountPercentageRaw / 100;
              } else if (discountPercentageRaw is double) {
                discountPercentage = discountPercentageRaw;
              }
            } else if (originalPrice > 0 && totalPrice < originalPrice) {
              //  Nếu không có discountPercentage nhưng có chênh lệch giá, tự tính
              discountPercentage = 1 - (totalPrice / originalPrice);
            }

            final promoCode = (discountPercentage > 0)
                ? (item['promoCode'] ?? selectedPromo?.tenKhuyenMai)
                : null;

            body = {
              'carId': itemId,
              'userId': passenger?.id,
              'pickupLocation': item['pickupLocation'],
              'dropoffLocation': item['dropoffLocation'],
              'pickupDate': item['pickupDate'],
              'dropoffDate': item['dropoffDate'],
              'numberOfGuests': item['numberOfGuests'],
              'totalPrice': totalPrice,
              'originalPrice': originalPrice,
              'discountPercentage': discountPercentage,
              'promoCode': promoCode,
              'specialRequest': item['note'],
              'paymentMethod': selectedPaymentMethod,
            };

            break;

          case 'flight':
            url = Uri.parse('${Config.apiURL}/book-flight');

            print('Đặt chuyến bay (Backend 1)');
            print(' Passengers: ${item['passengers']}');
            print('Total Price: ${item['totalPrice']}');
            print('Flight Info: ${item['flightInfo']}');
            print('BookingDetailsId: $orderId');
            print('URL Backend 1: $url');

            body = {
              'flightId': itemId,
              'passengers': [
                {
                  'name': passenger?.name ?? 'Unknown',
                  'email': passenger?.email ?? 'Unknown',
                }
              ],
              'totalPrice': item['totalPrice'],
              'flightInfo': item['flightInfo'],
              'bookingDetailsId': orderId,
            };

            try {
              final response1 = await http.post(
                url,
                headers: {
                  'Authorization': 'Bearer $token',
                  'Content-Type': 'application/json',
                },
                body: jsonEncode(body),
              );

              print(
                  'Phản hồi Backend 1: ${response1.statusCode} - ${response1.body}');

              if (response1.statusCode == 200 || response1.statusCode == 201) {
                final responseData = jsonDecode(response1.body);
                final newFlightId = responseData['flightId'];
                print(' Backend 1 thành công, flightId mới: $newFlightId');

                final selectedSeats = item['selectedSeat'] ??
                    item['flightInfo']['selectedSeat'] ??
                    [];
                final selectedSeatDetails =
                    item['flightInfo']['selectedSeatDetail'] ?? [];

                print('Số ghế đã chọn: ${selectedSeats.length}');
                bool allSeatsBooked = true;

                for (int i = 0; i < selectedSeats.length; i++) {
                  final seatNumber = selectedSeats[i];
                  print('Xử lý ghế: $seatNumber');

                  final seatDetail = selectedSeatDetails.firstWhere(
                    (s) => s['seatNumber'] == seatNumber,
                    orElse: () {
                      print(
                          'Không tìm thấy chi tiết cho ghế $seatNumber, dùng mặc định');
                      return {
                        'seatClass': 'Economy',
                        'price': item['totalPrice'] ?? 0,
                      };
                    },
                  );

                  final backend2Data = {
                    'flightId': newFlightId,
                    'passengerId': passenger?.id ?? '',
                    'seatNumber': seatNumber,
                    'seatClass': seatDetail['seatClass'],
                    'price': seatDetail['price'],
                    'note': 'Booked via backend 2',
                  };

                  print('Gửi tới Backend 2: ${Config.bookingAPI2}');
                  print('Dữ liệu gửi: ${jsonEncode(backend2Data)}');

                  try {
                    final response2 = await http.post(
                      Uri.parse('${Config.bookingAPI2}'),
                      headers: {
                        'Authorization': 'Bearer $token',
                        'Content-Type': 'application/json',
                      },
                      body: jsonEncode(backend2Data),
                    );

                    print(
                        ' Phản hồi Backend 2 cho ghế $seatNumber: ${response2.statusCode} - ${response2.body}');

                    if (response2.statusCode == 201) {
                      print('Đặt ghế $seatNumber thành công!');
                    } else {
                      print(' Lỗi khi đặt ghế $seatNumber: ${response2.body}');
                      allSeatsBooked = false;
                    }
                  } catch (e) {
                    print(
                        ' Lỗi khi gửi request đến Backend 2 cho ghế $seatNumber: $e');
                    allSeatsBooked = false;
                  }
                }

                if (allSeatsBooked) {
                  print('Backend 2 đặt toàn bộ ghế thành công.');
                } else {
                  print('Một số ghế không thể đặt thành công ở Backend 2.');
                }
              } else {
                print(
                    'Backend 1 lỗi: ${response1.statusCode} - ${response1.body}');
              }
            } catch (e) {
              print('Lỗi trong quá trình gửi request tới Backend 1: $e');
            }
            continue;

          case 'tour':
            url = Uri.parse('${Config.apiURL}/tourBooking/create');

            final tour = widget.tours.firstWhere(
              (t) => t.id == itemId,
              orElse: () => TourModel.empty(),
            );

            final adultCount = item['adultCount'] ?? 1;
            final childCount = item['childCount'] ?? 0;
            final totalAmount = item['totalPrice'] ?? item['price'] ?? 0.0;

            print('--- Tour Booking Log ---');
            print('Tour ID: ${tour.id}');
            print('Tour Name: ${tour.tourName}');

            print('Adult Count: $adultCount');
            print('Child Count: $childCount');
            print('Total Amount: $totalAmount');
            print('Raw Tour Data: ${tour.toJson()}');
            print('------------------------');

            body = {
              'tourId': itemId,
              'optionId': item['optionId'] ?? '',
              'userId': passenger?.id ?? '',
              'adultCount': item['adultCount'] ?? 1,
              'childCount': item['childCount'] ?? 0,
              'totalAmount': totalAmount,
              'paymentMethod': selectedPaymentMethod,
              'promoCode': selectedPromo?.tenKhuyenMai,
              'discountPercentage': item['discountPercentage'] != null
                  ? (item['discountPercentage'] is int
                      ? item['discountPercentage'] / 100
                      : item['discountPercentage'])
                  : 0,
            };
            break;
          default:
            continue;
        }

        final response = await http.post(
          url,
          headers: {
            'Authorization': 'Bearer $token',
            'Content-Type': 'application/json',
          },
          body: jsonEncode(body),
        );

        if (response.statusCode != 200 && response.statusCode != 201) {
          final errorData = json.decode(response.body);
          print('⚠️ Response status code: ${response.statusCode}');
print('⚠️ Response body: ${response.body}');

          throw Exception(errorData['error'] ?? 'Đặt dịch vụ thất bại');
        }
      }

      // Sau khi gửi đơn thành công, nếu chọn MoMo thì chuyển sang màn hình MoMo
      if (selectedPaymentMethod == 'MoMo') {
        Navigator.pop(context); // Pop loading dialog

        final result = await Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => MoMoCheckoutPaymentScreen(
              orderId: orderId,
              userEmail: userEmail,
              totalPrice: discountedTotal,
              originalPrice: originalTotal,
              selectedItems: widget.selectedItems,
            ),
          ),
        );

        // Nếu MoMo trả selectedItems về => tiếp tục trả về FavoriteRoomsScreen
        if (result is List<Map<String, dynamic>>) {
          Navigator.pop(context, result);
        }

        return; //  Dừng tại đây để tránh thực hiện tiếp phần dưới
      }
      if (selectedPaymentMethod == 'VNPay') {
        Navigator.pop(context); // Pop loading dialog

        final result = await Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => VNPCheckoutPaymentScreen(
              orderId: orderId,
              userEmail: userEmail,
              totalPrice: discountedTotal,
              originalPrice: originalTotal,
              selectedItems: widget.selectedItems,
            ),
          ),
        );

        if (result is List<Map<String, dynamic>>) {
          Navigator.pop(context, result);
        }

        return;
      }

// Nếu KHÔNG phải MoMo => xử lý như bình thường
      Navigator.pop(context); // Pop loading dialog

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Thanh toán thành công! Cảm ơn bạn đã sử dụng dịch vụ'),
        ),
      );

// Trả về selectedItems để FavoriteRoomsScreen xử lý xoá
      Navigator.pop(context, widget.selectedItems);
    } catch (e) {
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi thanh toán: $e')),
      );
    } finally {
      setState(() => isConfirming = false);
    }
  }

  Widget _buildCustomerInfo() {
    return Card(
      margin: const EdgeInsets.all(16),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            const CircleAvatar(
              radius: 24,
              backgroundColor: Colors.blue,
              child: Icon(Icons.person, color: Colors.white),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    passenger?.name ?? 'Khách hàng',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    passenger?.email ?? '',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey.shade600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    passenger?.sdt ?? 'Chưa có số điện thoại',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey.shade600,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildProductList() {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Sản phẩm đã chọn',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            ListView.separated(
              physics: const NeverScrollableScrollPhysics(),
              shrinkWrap: true,
              itemCount: widget.selectedItems.length,
              separatorBuilder: (context, index) => const Divider(height: 16),
              itemBuilder: (context, index) {
                final item = widget.selectedItems[index];
                final id = item['id'];
                final type = item['type'];

                PromoModel? promo = itemPromos[id];

                Widget? extraFields;

                switch (type) {
                  case 'room':
                    final room = widget.rooms.firstWhere(
                      (r) => r.id == id,
                      orElse: () => Room.empty(),
                    );
                    if (room.id.isNotEmpty) {
                      extraFields = Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                      );

                      return _buildProductItem(
                        title: 'Phòng: ${room.tenPhong}',
                        price: room.gia,
                        image: room.hinhAnhPhong,
                        promo: promo,
                        extraFields: extraFields,
                      );
                    }
                    break;

                  case 'car':
                    final car = widget.cars.firstWhere(
                      (c) => c.id == id,
                      orElse: () => CarItem.empty(),
                    );

                    if (car.id.isNotEmpty) {
                      extraFields = Column(
                        children: [
                          TextFormField(
                            decoration:
                                const InputDecoration(labelText: "Điểm trả"),
                            onChanged: (value) =>
                                item['dropoffLocation'] = value,
                          ),
                        ],
                      );

                      return _buildProductItem(
                        title: 'Xe: ${car.title}',
                        price: car.price.toDouble(),
                        image: car.imagePath,
                        promo: promo,
                        extraFields: extraFields,
                      );
                    }
                    break;

                  case 'cabin':
                    final cabin = widget.cabins.firstWhere(
                      (c) => c.id == id,
                      orElse: () => Cabin.empty(),
                    );
                    if (cabin.id.isNotEmpty) {
                      extraFields = Column();
                      final imageUrl = cabin.images.isNotEmpty
                          ? (cabin.images.first.startsWith('http')
                              ? cabin.images.first
                              : '${Config.baseImageURL}/${cabin.images.first}')
                          : 'https://via.placeholder.com/300';
                      print(
                          'Cabin image URL: ${cabin.images.isNotEmpty ? cabin.images.first : 'No image'}');
                      return _buildProductItem(
                        title: 'Cabin: ${cabin.name}',
                        price: cabin.price,
                        image: imageUrl,
                        promo: promo,
                        extraFields: extraFields,
                      );
                    }
                    break;
                  case 'flight':
                    print('Danh sách widget.flights:');
                    for (var f in widget.flights) {
                      print('- id: ${f.idflight}');
                    }

                    final flight = widget.flights.firstWhere(
                      (f) => f.idflight == id,
                      orElse: () => FlightModel.empty(),
                    );

                    print(' Tìm chuyến bay với id: $id');
                    print(
                        'Flight tìm được: ${flight.idflight.isNotEmpty ? flight.toJson() : 'Không tìm thấy'}');

                    if (flight.idflight.isNotEmpty) {
                      // Gán mặc định hành khách nếu chưa có và đã có passenger
                      if (item['passengers'] == null && passenger != null) {
                        item['passengers'] =
                            '${passenger!.name} (${passenger!.email})';
                      }

                      // Tạo controller với giá trị sẵn có
                      final controller =
                          TextEditingController(text: item['passengers']);

                      // Trường nhập thêm thông tin hành khách
                      final passengerField = TextFormField(
                        controller: controller,
                        decoration: const InputDecoration(
                          labelText: "Thông tin hành khách (tên, số ghế...)",
                        ),
                        onChanged: (value) => item['passengers'] = value,
                      );

                      // Hiển thị danh sách ghế đã chọn (nếu có)
                      final selectedSeats =
                          item['flightInfo']['selectedSeatDetail'] as List?;
                      Widget seatWidget = const SizedBox();

                      if (selectedSeats != null && selectedSeats.isNotEmpty) {
                        seatWidget = Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 8),
                            const Text(
                              "🪑 Ghế đã chọn:",
                              style: TextStyle(fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(height: 4),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: selectedSeats.map((seat) {
                                final seatMap = Map<String, dynamic>.from(seat);
                                return Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 8, vertical: 6),
                                  decoration: BoxDecoration(
                                    color: Colors.grey[100],
                                    border:
                                        Border.all(color: Colors.blueAccent),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text('Số ghế: ${seatMap['seatNumber']}',
                                          style: const TextStyle(
                                              fontWeight: FontWeight.bold)),
                                      Text(
                                          '${seatMap['seatClass']} - ${seatMap['price']} VNĐ',
                                          style: const TextStyle(fontSize: 12)),
                                    ],
                                  ),
                                );
                              }).toList(),
                            ),
                          ],
                        );
                      }

                      // Trả về giao diện đầy đủ
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Builder(
                            builder: (_) {
                              final baseURL = 'http://10.0.2.2:5000';
                              final imagePath = flight.image ?? '';
                              final cleanPath = imagePath.replaceAll('\\', '/');
                              final fullImageUrl = '$baseURL/$cleanPath';
                              print('🖼️ Flight image URL: $fullImageUrl');
                              return _buildProductItem(
                                title: 'Chuyến bay: ${flight.airlineName}',
                                price: flight.ticketPrice,
                                image: fullImageUrl,
                                promo: promo,
                                extraFields: passengerField,
                              );
                            },
                          ),
                          seatWidget,
                        ],
                      );
                    }
                    break;

                  case 'tour':
                    final tour = widget.tours.firstWhere(
                      (t) => t.id == id,
                      orElse: () => TourModel.empty(),
                    );

                    if (tour.id.isNotEmpty) {
                      final optionTitle = item['optionTitle'] ?? 'Không rõ';
                      final adultCount = item['adultCount'] ?? 0;
                      final childCount = item['childCount'] ?? 0;

                      extraFields = Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Tùy chọn: $optionTitle'),
                          const SizedBox(height: 4),
                          Text('Số người lớn: $adultCount'),
                          Text('Số trẻ em: $childCount'),
                        ],
                      );

                      return _buildProductItem(
                        title: 'Tour: ${tour.tourName}',
                        price: item['price'] ?? 0.0,
                        image: tour.image,
                        promo: null,
                        extraFields: extraFields,
                      );
                    }
                    break;
                }

                return const SizedBox.shrink();
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildProductItem({
    required String title,
    required double price,
    required String? image,
    required PromoModel? promo,
    Widget? extraFields,
  }) {
    final discountRate = (promo?.phanTramGiam ?? 0) / 100;
    final discountedPrice = price * (1 - discountRate);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: Image.network(
                image?.startsWith('http') == true
                    ? image!
                    : '${Config.apiURLIMG}$image',
                width: 70,
                height: 70,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Container(
                  width: 70,
                  height: 70,
                  color: Colors.grey[200],
                  child: const Icon(Icons.image, size: 40),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    NumberFormat.currency(locale: 'vi', symbol: '₫')
                        .format(price),
                    style: TextStyle(
                      decoration:
                          promo != null ? TextDecoration.lineThrough : null,
                      color: promo != null ? Colors.grey : null,
                    ),
                  ),
                  if (promo != null) ...[
                    const SizedBox(height: 4),
                    Text(
                      '${promo.tenKhuyenMai} (-${promo.phanTramGiam}%)',
                      style: const TextStyle(
                        fontSize: 12,
                        color: Colors.green,
                      ),
                    ),
                    Text(
                      NumberFormat.currency(locale: 'vi', symbol: '₫')
                          .format(discountedPrice),
                      style: const TextStyle(
                        fontSize: 14,
                        color: Colors.red,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (extraFields != null)
          Padding(
            padding: const EdgeInsets.only(top: 8.0),
            child: extraFields,
          ),
      ],
    );
  }

  // Widget _buildPromoSection() {
  //   return Card(
  //     margin: const EdgeInsets.symmetric(horizontal: 16),
  //     elevation: 2,
  //     shape: RoundedRectangleBorder(
  //       borderRadius: BorderRadius.circular(12),
  //     ),
  //     child: Padding(
  //       padding: const EdgeInsets.all(16),
  //       child: Column(
  //         crossAxisAlignment: CrossAxisAlignment.start,
  //         children: [
  //           Row(
  //             children: [
  //               const Icon(Icons.local_offer, color: Colors.orange),
  //               const SizedBox(width: 8),
  //               const Text(
  //                 'Mã khuyến mãi',
  //                 style: TextStyle(
  //                   fontSize: 16,
  //                   fontWeight: FontWeight.bold,
  //                 ),
  //               ),
  //             ],
  //           ),
  //           const SizedBox(height: 12),
  //           if (availablePromos.isNotEmpty)
  //             DropdownButtonFormField<PromoModel>(
  //               value: selectedPromo,
  //               decoration: InputDecoration(
  //                 border: OutlineInputBorder(
  //                   borderRadius: BorderRadius.circular(8),
  //                 ),
  //                 labelText: 'Chọn mã khuyến mãi',
  //                 prefixIcon: const Icon(Icons.arrow_drop_down),
  //               ),
  //               items: availablePromos.map((promo) {
  //                 return DropdownMenuItem<PromoModel>(
  //                   value: promo,
  //                   child: Text(promo.tenKhuyenMai),
  //                 );
  //               }).toList(),
  //               onChanged: (PromoModel? value) {
  //                 setState(() {
  //                   selectedPromo = value;
  //                   if (value != null) {
  //                     _promoCodeController.text = value.tenKhuyenMai;
  //                     _applyPromoCode();
  //                   }
  //                 });
  //               },
  //             ),
  //           const SizedBox(height: 12),
  //           const Text('Hoặc nhập mã khuyến mãi:'),
  //           const SizedBox(height: 8),
  //           Row(
  //             children: [
  //               Expanded(
  //                 child: TextField(
  //                   controller: _promoCodeController,
  //                   decoration: InputDecoration(
  //                     border: OutlineInputBorder(
  //                       borderRadius: BorderRadius.circular(8),
  //                     ),
  //                     hintText: 'Nhập mã khuyến mãi',
  //                   ),
  //                 ),
  //               ),
  //               const SizedBox(width: 8),
  //               ElevatedButton(
  //                 onPressed: isApplyingPromo ? null : _applyPromoCode,
  //                 style: ElevatedButton.styleFrom(
  //                   shape: RoundedRectangleBorder(
  //                     borderRadius: BorderRadius.circular(8),
  //                   ),
  //                   padding: const EdgeInsets.symmetric(horizontal: 16),
  //                 ),
  //                 child: isApplyingPromo
  //                     ? const SizedBox(
  //                         width: 20,
  //                         height: 20,
  //                         child: CircularProgressIndicator(strokeWidth: 2),
  //                       )
  //                     : const Text('Áp dụng'),
  //               ),
  //             ],
  //           ),
  //           if (selectedPromo != null) ...[
  //             const SizedBox(height: 12),
  //             Container(
  //               padding: const EdgeInsets.all(12),
  //               decoration: BoxDecoration(
  //                 color: Colors.green[50],
  //                 borderRadius: BorderRadius.circular(8),
  //               ),
  //               child: Column(
  //                 crossAxisAlignment: CrossAxisAlignment.start,
  //                 children: [
  //                   Text(
  //                     'Đang áp dụng: ${selectedPromo!.tenKhuyenMai}',
  //                     style: const TextStyle(
  //                       fontWeight: FontWeight.bold,
  //                       color: Colors.green,
  //                     ),
  //                   ),
  //                   const SizedBox(height: 4),
  //                   Text('Mô tả: ${selectedPromo!.moTa}'),
  //                   const SizedBox(height: 4),
  //                   Text('Điều kiện: ${selectedPromo!.dieuKienApDung}'),
  //                   const SizedBox(height: 4),
  //                   Text(
  //                     'HSD: ${DateFormat('dd/MM/yyyy').format(selectedPromo!.ngayKetThuc)}',
  //                   ),
  //                 ],
  //               ),
  //             ),
  //           ],
  //           if (promoMessage.isNotEmpty)
  //             Padding(
  //               padding: const EdgeInsets.only(top: 8),
  //               child: Text(
  //                 promoMessage,
  //                 style: TextStyle(
  //                   color: discountAmount > 0 ? Colors.green : Colors.red,
  //                 ),
  //               ),
  //             ),
  //         ],
  //       ),
  //     ),
  //   );
  // }

  Widget _buildPaymentMethodSection() {
    return Card(
      margin: const EdgeInsets.all(16),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Phương thức thanh toán',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            ...paymentMethods.map((payment) {
              return InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  setState(() =>
                      selectedPaymentMethod = payment['method'] as String);
                },
                child: Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    border: Border.all(
                      color: selectedPaymentMethod == payment['method']
                          ? Colors.blue
                          : Colors.grey.shade300,
                      width: 1.5,
                    ),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: payment['color'] as Color,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          payment['icon'] as IconData,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        payment['method'] as String,
                        style: const TextStyle(fontSize: 16),
                      ),
                      const Spacer(),
                      Radio<String>(
                        value: payment['method'] as String,
                        groupValue: selectedPaymentMethod,
                        onChanged: (value) {
                          setState(() => selectedPaymentMethod = value);
                        },
                        activeColor: Colors.blue,
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ],
        ),
      ),
    );
  }

  Widget _buildCheckoutBottomBar() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.3),
            spreadRadius: 2,
            blurRadius: 5,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          FutureBuilder<double>(
            future: _discountedTotalFuture,
            builder: (context, snapshot) {
              if (snapshot.hasData) {
                final discountedTotal = snapshot.data!;
                print('✅ Giá sau giảm (FutureBuilder): $discountedTotal');
                print('🔻 Số tiền giảm giá: $discountAmount');

                return Column(
                  children: [
                    if (discountAmount > 0)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 4),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text('Giảm giá:'),
                            Text(
                              NumberFormat.currency(locale: 'vi', symbol: '₫')
                                  .format(discountAmount),
                              style: const TextStyle(color: Colors.green),
                            ),
                          ],
                        ),
                      ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Tổng cộng:',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          NumberFormat.currency(locale: 'vi', symbol: '₫')
                              .format(discountedTotal),
                          style: const TextStyle(
                            fontSize: 18,
                            color: Colors.red,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ],
                );
              }

              return const CircularProgressIndicator();
            },
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: isConfirming ? null : _confirmCheckout,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue.shade700,
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              child: isConfirming
                  ? const SizedBox(
                      width: 24,
                      height: 24,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text(
                      'XÁC NHẬN THANH TOÁN',
                      style: TextStyle(
                        fontSize: 16,
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.blue.shade700,
        title: const Text(
          'Thanh toán',
          style: TextStyle(color: Colors.white),
        ),
        centerTitle: true,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.white),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: isLoadingPassenger
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              child: Column(
                children: [
                  _buildCustomerInfo(),
                  _buildProductList(),
                  // _buildPromoSection(),
                  _buildPaymentMethodSection(),
                  const SizedBox(
                      height:
                          100), // Extra padding to ensure bottom bar doesn't overlap
                ],
              ),
            ),
      bottomNavigationBar: _buildCheckoutBottomBar(),
    );
  }
}
