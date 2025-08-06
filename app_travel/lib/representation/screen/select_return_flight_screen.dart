import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Seat_model.dart';
import 'package:travel_app/Data/model/flight_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';

class SelectReturnFlightScreen extends StatefulWidget {
  static const String routeName = '/select_return_flight';
  final List<FlightModel> returnFlights;
  final FlightModel originalFlight;

  const SelectReturnFlightScreen({
    Key? key,
    required this.returnFlights,
    required this.originalFlight,
  }) : super(key: key);

  @override
  _SelectReturnFlightScreenState createState() => _SelectReturnFlightScreenState();
}

class _SelectReturnFlightScreenState extends State<SelectReturnFlightScreen> {
  final Map<String, List<Seat>> _seatsCache = {};
  String _loadingFlightId = '';
  final Set<String> _selectedSeats = {};
  final List<Seat> _selectedSeatDetails = [];
  FlightModel? _selectedFlight;
  bool _isLoadingSeats = false;
  String? _errorMessage;
  String? _token;

  @override
  void initState() {
    super.initState();
    _loadToken();
    print('Initialized with ${widget.returnFlights.length} return flights');
  }

  Future<void> _loadToken() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      setState(() {
        _token = prefs.getString('token');
      });
    } catch (e) {
      print('Error loading token: $e');
    }
  }

  Future<void> _fetchSeats(String flightId) async {
    if (_seatsCache.containsKey(flightId)) {
      setState(() {
        _isLoadingSeats = false;
        _errorMessage = null;
      });
      return;
    }

    setState(() {
      _isLoadingSeats = true;
      _loadingFlightId = flightId;
      _errorMessage = null;
    });

    try {
      final url = Uri.parse('http://10.0.2.2:5000/api/flights/$flightId/seats');
      print('📡 Fetching seats from: $url');
      final response = await http.get(url);

     
      print(' Raw response body for flight $flightId: ${response.body}');
    

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final seatsData = (data['seats'] as List?) ?? [];

        print(' Received ${seatsData.length} seats for flight $flightId');

        final seats = seatsData.map((seatJson) {
          try {
            return Seat.fromDatabase(seatJson);
          } catch (e) {
            print(' Error parsing seat: $e\nData: $seatJson');
            return null;
          }
        }).whereType<Seat>().toList();

        setState(() {
          _seatsCache[flightId] = seats;
          _isLoadingSeats = false;
        });
      } else {
        setState(() {
          _errorMessage = 'Lỗi tải ghế: ${response.statusCode}';
          _isLoadingSeats = false;
        });
      }
    } catch (e) {
      setState(() {
        _errorMessage = 'Lỗi kết nối: $e';
        _isLoadingSeats = false;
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

  Widget _buildFlightCard(FlightModel flight) {
    print('--- Bắt đầu xây dựng FlightCard cho Flight ID: ${flight.idflight} ---');
  print('Airline Name: ${flight.airlineName}');
  print('Departure: ${flight.departure}, Destination: ${flight.destination}');
  print('Departure Time: ${flight.departureTime}, Arrival Time: ${flight.arrivalTime}');
  print('Ticket Price: ${flight.ticketPrice}');
  print('Flight Image Path: ${flight.image}');
    final duration = flight.arrivalTime.difference(flight.departureTime);
    final durationStr = "${duration.inHours}h ${duration.inMinutes.remainder(60)}m";
    final isSelected = _selectedFlight?.idflight == flight.idflight;

    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(
          color: isSelected ? Colors.blue : Colors.grey[300]!,
          width: isSelected ? 2 : 1,
        ),
      ),
      child: InkWell(
        onTap: () async {
          setState(() {
            _selectedFlight = flight;
            _selectedSeats.clear();
            _selectedSeatDetails.clear();
          });
          await _fetchSeats(flight.idflight);
        },
        borderRadius: BorderRadius.circular(16),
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
                            fontWeight: FontWeight.bold,
                            fontSize: 18,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          "${flight.departure} → ${flight.destination}",
                          style: TextStyle(
                            color: Colors.blue[800],
                            fontWeight: FontWeight.w500,
                          ),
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
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        Text(
                          DateFormat('dd/MM/yyyy').format(flight.departureTime),
                          style: const TextStyle(fontSize: 12),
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
                            fontWeight: FontWeight.w500,
                          ),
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
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        Text(
                          DateFormat('dd/MM/yyyy').format(flight.arrivalTime),
                          style: const TextStyle(fontSize: 12),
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
                      fontSize: 16,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSeatSelection() {
    if (_selectedFlight == null) return const SizedBox.shrink();

    final seats = _seatsCache[_selectedFlight!.idflight] ?? [];
    final hasError = _errorMessage != null;
    final isLoading = _isLoadingSeats && _loadingFlightId == _selectedFlight!.idflight;
    print("🎯 Hiển thị ghế cho: ${_selectedFlight?.idflight}, total: ${seats.length}");

    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      margin: const EdgeInsets.only(top: 16),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  "Chọn ghế",
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                if (_selectedSeats.isNotEmpty)
                  Text(
                    "Đã chọn: ${_selectedSeats.length} ghế",
                    style: TextStyle(
                      color: Colors.blue[800],
                      fontSize: 14,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),

            if (isLoading)
              const Center(child: CircularProgressIndicator()),

            if (hasError)
              Center(
                child: Column(
                  children: [
                    const Icon(Icons.error_outline, color: Colors.red, size: 40),
                    const SizedBox(height: 8),
                    Text(
                      _errorMessage!,
                      style: const TextStyle(color: Colors.red),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 8),
                    ElevatedButton(
                      onPressed: () => _fetchSeats(_selectedFlight!.idflight),
                      child: const Text("Thử lại"),
                    ),
                  ],
                ),
              ),

            if (!isLoading && !hasError && seats.isEmpty)
              const Center(
                child: Text(
                  "Không có ghế nào khả dụng",
                  style: TextStyle(color: Colors.grey),
                ),
              ),

            if (!isLoading && !hasError && seats.isNotEmpty)
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: seats.map((seat) {
                  final isSelected = _selectedSeats.contains(seat.seatNumber);
                  final isUnavailable = !seat.isAvailable;
                  final cleanPath = (seat.seatImage).replaceAll('\\', '/');
                  final fullImageUrl = 'http://10.0.2.2:5000/$cleanPath';

                  return Tooltip(
                    message: isUnavailable
                        ? "Ghế đã được đặt"
                        : "${seat.seatNumber} - ${NumberFormat('#,###').format(seat.price)} VND",
                    child: GestureDetector(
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
                            },
                      child: Opacity(
                        opacity: isUnavailable ? 0.5 : 1.0,
                        child: Container(
                          width: 80,
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? Colors.blue[100]
                                : Colors.grey[100],
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: isSelected
                                  ? Colors.blue
                                  : isUnavailable
                                      ? Colors.grey
                                      : Colors.grey[300]!,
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
                    ),
                  );
                }).toList(),
              ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Chọn chuyến bay khứ hồi"),
        backgroundColor: Colors.blue,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.shopping_cart),
            onPressed: () {
              if (_token != null) {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => CartScreen(token: _token!),
                  ),
                );
              } else {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Vui lòng đăng nhập để xem giỏ hàng'),
                  ),
                );
                Navigator.pushNamed(context, '/login_screen');
              }
            },
          ),
        ],
      ),
      body: widget.returnFlights.isEmpty
          ? const Center(
              child: Padding(
                padding: EdgeInsets.all(32.0),
                child: Text(
                  "Không có chuyến bay khứ hồi nào khả dụng",
                  style: TextStyle(fontSize: 16, color: Colors.grey),
                ),
              ),
            )
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ...widget.returnFlights.map((flight) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 16),
                      child: _buildFlightCard(flight),
                    );
                  }).toList(),

                  _buildSeatSelection(),

                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () {
                        if (_selectedFlight == null) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Vui lòng chọn chuyến bay'),
                            ),
                          );
                          return;
                        }

                        if (_selectedSeats.isEmpty) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Vui lòng chọn ít nhất một ghế'),
                            ),
                          );
                          return;
                        }

                        final updatedFlight = FlightModel(
                          idflight: _selectedFlight!.idflight,
                          airlineName: _selectedFlight!.airlineName,
                          departure: _selectedFlight!.departure,
                          destination: _selectedFlight!.destination,
                          departureTime: _selectedFlight!.departureTime,
                          arrivalTime: _selectedFlight!.arrivalTime,
                          seatClass: _selectedFlight!.seatClass,
                          seatCount: _selectedFlight!.seatCount,
                          ticketPrice: _selectedFlight!.ticketPrice,
                          flightStatus: _selectedFlight!.flightStatus,
                          image: _selectedFlight!.image,
                          ticketTypes: _selectedFlight!.ticketTypes,
                          selectedSeat: _selectedSeats.toList(),
                          selectedSeatDetail: _selectedSeatDetails,
                        );

                        Navigator.pop(context, {
                          'flight': updatedFlight.toJson(),
                          'selectedSeats': _selectedSeats.toList(),
                          'selectedSeatDetails':
                              _selectedSeatDetails.map((s) => s.toJson()).toList(),
                        });
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.orange,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                      child: const Text(
                        "XÁC NHẬN CHUYẾN BAY VỀ",
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
    );
  }
}