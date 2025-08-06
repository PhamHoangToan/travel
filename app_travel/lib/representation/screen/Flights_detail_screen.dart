import 'dart:convert';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Invoice_model.dart';
import 'package:travel_app/Data/model/Seat_model.dart';
import 'package:travel_app/Data/model/bookingDetails_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/Data/model/passenger_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/CustomerInfo_screen.dart';
import 'package:travel_app/representation/screen/CustomerInformation_Flight_Screen.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';
import 'package:travel_app/representation/screen/select_return_flight_screen.dart';
import 'package:travel_app/services/booking_sevice.dart';
import 'package:intl/intl.dart';

class FlightsDetailScreen extends StatefulWidget {
  static const String routeName = '/flights_detail_screen';

  final FlightModel flightModel;

  const FlightsDetailScreen({
    Key? key,
    required this.flightModel,
  }) : super(key: key);

  @override
  _FlightsDetailScreenState createState() => _FlightsDetailScreenState();
}

class _FlightsDetailScreenState extends State<FlightsDetailScreen> {
  List<KhachHangModel> passengers = [];
  List<dynamic> seats = [];
  bool isLoadingSeats = false;
  bool isLoadingPassengers = false;
  bool seatsFetched = false;
  final Set<String> _selectedSeats = {};
  bool isRoundTrip = false;
  FlightModel? returnFlight;
  bool isLoadingReturnFlights = false;
  bool isFavorite = false;
  String? userId;
  String? token;
  List<Seat> _selectedSeatDetails = [];

  @override
  void initState() {
    super.initState();
    _fetchSeats();
    _fetchCurrentPassenger();
    _initUserData();
  }

  Future<void> _initUserData() async {
    final prefs = await SharedPreferences.getInstance();
    userId = prefs.getString('userId');
    token = prefs.getString('token');

    if (userId != null) {
      await _checkFavoriteStatus();
    }
  }

  // Lấy userId từ SharedPreferences
  Future<void> _loadUserId() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      userId = prefs.getString('userId');
    });
  }

  // Lấy token từ SharedPreferences
  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  // Kiểm tra trạng thái giỏ hàng
  Future<void> _checkFavoriteStatus() async {
    if (userId == null) return;

    try {
      final response = await http.get(
        Uri.parse('${Config.apiURL}/user/khachhang/$userId/favorite-flights'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final favoriteFlights = data['favoriteFlights'] as List;
        setState(() {
          isFavorite = favoriteFlights.any(
              (flight) => flight['idflight'] == widget.flightModel.idflight);
        });
      } else {
        debugPrint('Failed to check favorite status: ${response.statusCode}');
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Không thể kiểm tra trạng thái giỏ hàng')),
        );
      }
    } catch (e) {
      debugPrint('Error checking favorite status: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi kiểm tra hior hàng: ${e.toString()}')),
      );
    }
  }

  // Thêm hoặc xóa chuyến bay khỏi danh sách giỏ hàng
  Future<void> _toggleFavorite() async {
    if (userId == null) {
      Navigator.pushNamed(context, '/login_screen');
      return;
    }

    if (_selectedSeats.isEmpty || _selectedSeatDetails.isEmpty) {
      print('⚠️ _selectedSeats: $_selectedSeats');
      print('⚠️ _selectedSeatDetails: $_selectedSeatDetails');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng chọn ít nhất một ghế để thêm vào Giỏ hàng'),
        ),
      );
      return;
    }

    try {
      final isAdding = !isFavorite;

      final url = isAdding
          ? Uri.parse('${Config.apiURL}/khachhang/$userId/favorite-flight')
          : Uri.parse(
              '${Config.apiURL}/khachhang/$userId/favorite-flight/${widget.flightModel.idflight}');

      final body = isAdding
          ? json.encode({
              'flightId': widget.flightModel.idflight,
              'selectedSeat': _selectedSeats.toList(),
              'selectedSeatDetail':
                  _selectedSeatDetails.map((seat) => seat.toJson()).toList(),
            })
          : null;

      final response = isAdding
          ? await http.post(
              url,
              headers: {'Content-Type': 'application/json'},
              body: body,
            )
          : await http.delete(url);

      if (response.statusCode == 200) {
        setState(() {
          isFavorite = !isFavorite;
        });

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
                isFavorite ? 'Đã thêm vào Giỏ hàng' : 'Đã xóa khỏi Giỏ hàng'),
          ),
        );

        if (isFavorite) {
          Navigator.pushNamed(
            context,
            CartScreen.routeName,
            arguments: {'token': token},
          );
        }
      } else {
        debugPrint('❌ Failed to toggle favorite: ${response.statusCode}');
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Thao tác giỏ hàng thất bại')),
        );
      }
    } catch (e) {
      debugPrint('❌ Error toggling favorite: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi giỏ hàng: ${e.toString()}')),
      );
    }
  }

  Future<void> _fetchSeats() async {
    if (seatsFetched) return;

    setState(() {
      isLoadingSeats = true;
    });

    try {
      final url = Uri.parse(
          'http://10.0.2.2:5000/api/flights/${widget.flightModel.idflight}/seats');
      final response = await http.get(url);

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        setState(() {
          seats = data['seats'] ?? [];
        });
      } else {
        debugPrint(
            'Failed to load seats for flight ${widget.flightModel.idflight}: ${response.statusCode}');
      }
    } catch (e) {
      debugPrint('Error loading seats: $e');
    } finally {
      setState(() {
        isLoadingSeats = false;
        seatsFetched = true;
      });
    }
  }

  Future<void> _fetchCurrentPassenger() async {
    setState(() {
      isLoadingPassengers = true;
    });

    try {
      final token = await _getToken();
      if (token == null) {
        debugPrint('No token found. User might not be logged in.');
        Navigator.pushNamed(context, '/login_screen');
        return;
      }

      final url = Uri.parse('${Config.apiURL}/user/profile');
      final response = await http.get(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final passenger = KhachHangModel.fromJson(data);
        setState(() {
          passengers = [passenger];
        });
      } else {
        debugPrint('Failed to load current passenger: ${response.statusCode}');
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể tải thông tin khách hàng')),
        );
      }
    } catch (e) {
      debugPrint('Error loading current passenger: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
            content: Text('Lỗi tải thông tin khách hàng: ${e.toString()}')),
      );
    } finally {
      setState(() {
        isLoadingPassengers = false;
      });
    }
  }

  Future<List<FlightModel>> _fetchReturnFlights(
      FlightModel originalFlight) async {
    setState(() {
      isLoadingReturnFlights = true;
    });

    try {
      final url = Uri.parse(
          'http://10.0.2.2:5000/api/flights/return-flights/${originalFlight.departure}/${originalFlight.destination}');
      print('Đang gọi API chuyến bay khứ hồi: $url');

      final response = await http.get(url);

      print(' Trạng thái phản hồi chuyến bay khứ hồi: ${response.statusCode}');

      print(' Dữ liệu phản hồi thô chuyến bay khứ hồi: ${response.body}');

      if (response.statusCode == 200) {
        final data = json.decode(response.body) as List;

        print(' Đã nhận ${data.length} chuyến bay khứ hồi.');
        return data
            .map((json) =>
                FlightModel.fromDatabase(json as Map<String, dynamic>))
            .toList();
      } else {
        print(' Thất bại khi tải chuyến bay khứ hồi: ${response.statusCode}');
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể tải chuyến bay khứ hồi')),
        );
        return [];
      }
    } catch (e) {
      print(' Lỗi khi tải chuyến bay khứ hồi: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi tải chuyến bay khứ hồi: ${e.toString()}')),
      );
      return [];
    } finally {
      setState(() {
        isLoadingReturnFlights = false;
      });
    }
  }

  Widget _buildFlightImage(String? imagePath) {
    const defaultImage = 'https://i.imgur.com/JfPrEvm.png';
    const baseURL = 'http://10.0.2.2:5000';

    if (imagePath == null || imagePath.isEmpty) {
      return Image.network(
        defaultImage,
        height: 80,
        width: 80,
        fit: BoxFit.cover,
      );
    }

    final cleanPath = imagePath.replaceAll('\\', '/');
    final fullImageUrl = '$baseURL/$cleanPath';

    return Image.network(
      fullImageUrl,
      height: 80,
      width: 80,
      fit: BoxFit.cover,
      errorBuilder: (context, error, stackTrace) {
        return Image.network(
          defaultImage,
          height: 80,
          width: 80,
          fit: BoxFit.cover,
        );
      },
    );
  }

  Future<void> _editPassenger(int index) async {
    final editedPassenger = await showDialog<KhachHangModel>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("Chỉnh sửa hành khách"),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: TextEditingController(text: passengers[index].name),
                decoration: const InputDecoration(labelText: "Tên hành khách"),
                onChanged: (value) {
                  passengers[index] = passengers[index].copyWith(name: value);
                },
              ),
              TextField(
                controller:
                    TextEditingController(text: passengers[index].email),
                decoration: const InputDecoration(labelText: "Email"),
                onChanged: (value) {
                  passengers[index] = passengers[index].copyWith(email: value);
                },
              ),
              TextField(
                controller: TextEditingController(text: passengers[index].cccd),
                decoration: const InputDecoration(labelText: "CCCD"),
                onChanged: (value) {
                  passengers[index] = passengers[index].copyWith(cccd: value);
                },
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text("Hủy"),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, passengers[index]),
            child: const Text("Lưu"),
          ),
        ],
      ),
    );

    if (editedPassenger != null) {
      setState(() {
        passengers[index] = editedPassenger;
      });
    }
  }

  Widget buildPassengerInfo(List<KhachHangModel> passengers) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          "Thông tin khách hàng",
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),
        if (passengers.isEmpty)
          const Text(
            "Không có thông tin khách hàng",
            style: TextStyle(color: Colors.grey),
          ),
        if (passengers.isNotEmpty)
          Card(
            elevation: 2,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              passengers[0].name ?? "Không có tên",
                              style: const TextStyle(
                                  fontWeight: FontWeight.bold, fontSize: 16),
                            ),
                            if (passengers[0].email != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text(
                                  passengers[0].email!,
                                  style: TextStyle(color: Colors.grey[600]),
                                ),
                              ),
                          ],
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.edit, color: Colors.blue),
                        onPressed: () => _editPassenger(0),
                      ),
                    ],
                  ),
                  const Divider(height: 20),
                  if (passengers[0].cccd != null &&
                      passengers[0].cccd!.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(
                        children: [
                          Icon(Icons.credit_card,
                              size: 20, color: Colors.grey[600]),
                          const SizedBox(width: 8),
                          Text("CCCD: ${passengers[0].cccd}"),
                        ],
                      ),
                    ),
                  if (passengers[0].ngaySinh != null)
                    Row(
                      children: [
                        Icon(Icons.cake, size: 20, color: Colors.grey[600]),
                        const SizedBox(width: 8),
                        Text(
                          "Ngày sinh: ${DateFormat('dd/MM/yyyy').format(passengers[0].ngaySinh!)}",
                        ),
                      ],
                    ),
                ],
              ),
            ),
          ),
        const SizedBox(height: 16),
        ElevatedButton(
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.white,
            foregroundColor: Colors.blue,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8),
              side: BorderSide(color: Colors.blue.shade300),
            ),
            padding: const EdgeInsets.symmetric(vertical: 12),
          ),
          onPressed: () async {
            final newPassenger = await Navigator.push(
              context,
              MaterialPageRoute(builder: (context) => CustomerInfoScreen()),
            );

            if (newPassenger != null) {
              setState(() {
                passengers.add(KhachHangModel(
                  id: DateTime.now().millisecondsSinceEpoch.toString(),
                  name:
                      "${newPassenger['lastName']} ${newPassenger['firstName']}",
                  email: newPassenger['email'],
                  cccd: newPassenger['cccd'] ?? "",
                  ngaySinh: DateTime.parse(newPassenger['birthDate']),
                  password: "",
                ));
              });
            }
          },
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: const [
              Icon(Icons.person_add, size: 20),
              SizedBox(width: 8),
              Text("Thêm hành khách khác"),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildFlightCard(FlightModel flight) {
    final duration =
        flight.arrivalTime.difference(flight.departureTime).inMinutes;
    final durationStr = "${duration ~/ 60}h ${duration % 60}m";

    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: _buildFlightImage(flight.image),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        flight.airlineName,
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 18),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        "${flight.departure} → ${flight.destination}",
                        style: TextStyle(
                            color: Colors.blue[800],
                            fontWeight: FontWeight.w500),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        "Thời gian bay: $durationStr • ${flight.seatClass}",
                        style: TextStyle(color: Colors.grey[600]),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Container(
              decoration: BoxDecoration(
                color: Colors.blue[50],
                borderRadius: BorderRadius.circular(12),
              ),
              padding: const EdgeInsets.all(12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        "Khởi hành",
                        style: TextStyle(color: Colors.grey[600], fontSize: 12),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        DateFormat('HH:mm').format(flight.departureTime),
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      Text(
                        DateFormat('dd/MM/yyyy').format(flight.departureTime),
                        style: TextStyle(fontSize: 12),
                      ),
                    ],
                  ),
                  Column(
                    children: [
                      Icon(Icons.flight_takeoff, color: Colors.blue[800]),
                      Text(
                        durationStr,
                        style: TextStyle(
                            color: Colors.blue[800],
                            fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        "Đến nơi",
                        style: TextStyle(color: Colors.grey[600], fontSize: 12),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        DateFormat('HH:mm').format(flight.arrivalTime),
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      Text(
                        DateFormat('dd/MM/yyyy').format(flight.arrivalTime),
                        style: TextStyle(fontSize: 12),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  "Giá vé:",
                  style: TextStyle(color: Colors.grey[600]),
                ),
                Text(
                  "${NumberFormat('#,###').format(flight.ticketPrice)} VND",
                  style: const TextStyle(
                      color: Colors.red,
                      fontWeight: FontWeight.bold,
                      fontSize: 16),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSeatSelection() {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              "Chọn ghế",
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            if (isLoadingSeats)
              const Center(child: CircularProgressIndicator()),
            if (!isLoadingSeats && seats.isNotEmpty)
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: seats.map((seatMap) {
                  final seat = Seat.fromDatabase(seatMap);
                  final isSelected = _selectedSeats.contains(seat.seatNumber);
                  final cleanPath =
                      (seatMap['seatImage'] ?? '').replaceAll('\\', '/');
                  final fullImageUrl = 'http://10.0.2.2:5000/$cleanPath';

                  final isUnavailable = !seat.isAvailable;

                  return GestureDetector(
                    onTap: isUnavailable
                        ? null
                        : () {
                            setState(() {
                              if (isSelected) {
                                _selectedSeats.remove(seat.seatNumber);
                                _selectedSeatDetails.removeWhere(
                                    (s) => s.seatNumber == seat.seatNumber);
                              } else {
                                _selectedSeats.add(seat.seatNumber);
                                _selectedSeatDetails.add(seat);
                              }
                            });

                            print(' _selectedSeats: $_selectedSeats');
                            print(
                                ' _selectedSeatDetails: ${_selectedSeatDetails.map((e) => e.toJson())}');
                          },
                    child: Opacity(
                      opacity: isUnavailable ? 0.4 : 1.0,
                      child: Container(
                        width: 80,
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color:
                              isSelected ? Colors.blue[100] : Colors.grey[100],
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: isSelected ? Colors.blue : Colors.grey[300]!,
                            width: 1.5,
                          ),
                        ),
                        child: Column(
                          children: [
                            Image.network(
                              fullImageUrl,
                              height: 40,
                              width: 40,
                              fit: BoxFit.cover,
                              errorBuilder: (context, error, stackTrace) {
                                return Image.network(
                                  'https://i.imgur.com/JfPrEvm.png',
                                  height: 40,
                                  width: 40,
                                  fit: BoxFit.cover,
                                );
                              },
                            ),
                            const SizedBox(height: 4),
                            Text(
                              seat.seatNumber,
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: isSelected
                                    ? Colors.blue[800]
                                    : isUnavailable
                                        ? Colors.grey
                                        : Colors.black,
                              ),
                            ),
                            Text(
                              "${NumberFormat('#,###').format(seat.price)} VND",
                              style: TextStyle(
                                fontSize: 10,
                                color: isSelected
                                    ? Colors.blue[800]
                                    : isUnavailable
                                        ? Colors.grey
                                        : Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            if (!isLoadingSeats && seats.isEmpty)
              const Center(
                child: Text("Không có thông tin ghế ngồi"),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildRoundTripOption() {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  "Vé khứ hồi",
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                Switch(
                  value: isRoundTrip,
                  onChanged: (value) {
                    setState(() {
                      isRoundTrip = value;
                      if (!value) returnFlight = null;
                    });
                  },
                  activeColor: Colors.blue,
                ),
              ],
            ),
            if (isRoundTrip) ...[
              const SizedBox(height: 12),
              if (returnFlight == null)
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: Colors.blue,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                      side: BorderSide(color: Colors.blue.shade300),
                    ),
                    minimumSize: const Size(double.infinity, 48),
                  ),
                  onPressed: () async {
                    try {
                      final returnFlights =
                          await _fetchReturnFlights(widget.flightModel);

                      if (returnFlights.isEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content: Text('Không có chuyến bay khứ hồi nào')),
                        );
                        return;
                      }

                      final result = await Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => SelectReturnFlightScreen(
                            returnFlights: returnFlights,
                            originalFlight: widget.flightModel,
                          ),
                        ),
                      );

                      if (result != null && result is Map<String, dynamic>) {
                        final flightData = result['flight'];
                        if (flightData != null) {
                          setState(() {
                            returnFlight = FlightModel.fromJson(flightData);
                          });
                        }
                      }
                    } catch (e) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                            content: Text(
                                'Lỗi khi tải chuyến bay khứ hồi: ${e.toString()}')),
                      );
                    }
                  },
                  child: isLoadingReturnFlights
                      ? const CircularProgressIndicator(color: Colors.blue)
                      : const Text("Chọn chuyến bay về"),
                ),
              if (returnFlight != null) ...[
                const SizedBox(height: 8),
                Stack(
                  children: [
                    _buildFlightCard(returnFlight!),
                    Positioned(
                      top: 8,
                      right: 8,
                      child: IconButton(
                        icon: const Icon(Icons.close, color: Colors.red),
                        onPressed: () {
                          setState(() {
                            returnFlight = null;
                          });
                        },
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Chi tiết chuyến bay"),
        backgroundColor: Colors.blue,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.shopping_cart),
            onPressed: () {
              if (token != null) {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => CartScreen(token: token!),
                  ),
                );
              } else {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                      content: Text('Vui lòng đăng nhập để xem giỏ hàng')),
                );
                Navigator.pushNamed(context, '/login_screen');
              }
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            _buildFlightCard(widget.flightModel),
            const SizedBox(height: 16),
            _buildRoundTripOption(),
            const SizedBox(height: 16),
            _buildSeatSelection(),
            const SizedBox(height: 16),
            Card(
              elevation: 4,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: isLoadingPassengers
                    ? const Center(child: CircularProgressIndicator())
                    : buildPassengerInfo(passengers),
              ),
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: _toggleFavorite,
                    icon: Icon(
                      isFavorite
                          ? Icons.shopping_cart
                          : Icons.add_shopping_cart,
                      color: isFavorite ? Colors.red : Colors.white,
                    ),
                    label: Text(
                      isFavorite ? 'Đã thêm vào giỏ hàng' : 'Thêm vào giỏ hàng',
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor:
                          isFavorite ? Colors.white : Colors.blue[800],
                      foregroundColor: isFavorite ? Colors.red : Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                        side: BorderSide(
                          color: isFavorite ? Colors.red : Colors.transparent,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.orange,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    onPressed: () async {
                      if (passengers.isEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content:
                                  Text('Vui lòng thêm ít nhất một hành khách')),
                        );
                        return;
                      }

                      if (_selectedSeats.isEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content: Text('Vui lòng chọn ít nhất một ghế')),
                        );
                        return;
                      }

                      if (isRoundTrip && returnFlight == null) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content: Text('Vui lòng chọn chuyến bay về')),
                        );
                        return;
                      }

                      double totalPrice =
                          widget.flightModel.ticketPrice * passengers.length;
                      if (isRoundTrip && returnFlight != null) {
                        totalPrice +=
                            returnFlight!.ticketPrice * passengers.length;
                      }

                      final invoice = Invoice(
                        id: "INV-${Random().nextInt(100000)}",
                        isRequested: false,
                        details: "Flight booking invoice",
                        totalPrice: totalPrice,
                      );

                      final bookingId =
                          "BKG${DateTime.now().millisecondsSinceEpoch}${Random().nextInt(9999).toString().padLeft(4, '0')}";

                      final booking = BookingDetails(
                        id: bookingId,
                        passengers: passengers,
                        flightModel: widget.flightModel,
                        returnFlightModel: returnFlight,
                        invoice: invoice,
                        totalPrice: totalPrice.round(),
                        selectedSeat: _selectedSeats.toList(),
                      );

                      final success = await BookingService.bookFlight(booking);
                      if (success) {
                        Navigator.pushNamed(
                          context,
                          CustomerinformationFlightScreen.routeName,
                          arguments: booking,
                        );
                      } else {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content:
                                  Text('Đặt vé thất bại, vui lòng thử lại')),
                        );
                      }
                    },
                    child: const Text(
                      "ĐẶT VÉ NGAY",
                      style: TextStyle(fontSize: 16),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
