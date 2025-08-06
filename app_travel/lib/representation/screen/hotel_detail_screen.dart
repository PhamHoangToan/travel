import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:travel_app/Data/model/Service_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/Data/model/review_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/core/constants/color_constants.dart';
import 'package:travel_app/helpers/asset_helper.dart';
import 'package:travel_app/helpers/image_helper.dart';
import 'package:travel_app/representation/screen/review_screen.dart';
import 'package:travel_app/representation/widgets/item_room_booking_widget.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:travel_app/services/HotelService.dart';
import 'package:travel_app/services/ReviewService.dart';
import 'package:travel_app/services/fetchRoomsByHotel.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;

class HotelDetailScreen extends StatefulWidget {
  static const String routeName = '/hotel_detail_screen';

  final HotelModel hotelModel;
  final DateTime startDate;
  final DateTime endDate;

  const HotelDetailScreen({
    Key? key,
    required this.hotelModel,
    required this.startDate,
    required this.endDate,
  }) : super(key: key);

  @override
  State<HotelDetailScreen> createState() => _HotelDetailScreenState();
}

class _HotelDetailScreenState extends State<HotelDetailScreen> {
  List<HotelServiceModel> _services = [];
  bool _isLoadingServices = true;
  List<DanhGia> _danhGiaList = [];
  late final Future<List<Room>> _roomsFuture;
  late final Future<HotelModel> _hotelFuture;
  late final Future<List<DateTime>> _bookedDatesFuture;
  bool _isMapExpanded =
      false; // Trạng thái bản đồ: thu gọn (false) hay mở rộng (true)

  @override
  void initState() {
    super.initState();
    _loadServices();
    fetchDanhGia();
    // _roomsFuture = fetchRoomsByHotel(widget.hotelModel.id);
    _hotelFuture = fetchHotelById(widget.hotelModel.id);
    _bookedDatesFuture = fetchBookedDates(widget.hotelModel.id);
    _roomsFuture = fetchAvailableRooms();
  }

  Future<List<Room>> fetchAvailableRooms() async {
    final response = await http.get(
      Uri.parse('${Config.apiURL}/available-rooms').replace(queryParameters: {
        'hotelId': widget.hotelModel.id,
        'startDate': widget.startDate.toIso8601String(),
        'endDate': widget.endDate.toIso8601String(),
      }),
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': 'Bearer your_token', nếu có token
      },
    );

    if (response.statusCode == 200) {
      final List<dynamic> data = jsonDecode(response.body);
      return data.map((room) => Room.fromJson(room)).toList();
    } else {
      throw Exception('Failed to load available rooms');
    }
  }

  Future<void> fetchDanhGia() async {
    final result = await getDanhGiaByKhachSan(widget.hotelModel.id);
    setState(() {
      _danhGiaList = result;
    });
  }

  Future<void> _loadServices() async {
    try {
      final services = await fetchHotelServices(widget.hotelModel.id);
      setState(() {
        _services = services;
        _isLoadingServices = false;
      });
    } catch (e) {
      print('Error fetching services: $e');
      setState(() {
        _isLoadingServices = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final hotel = widget.hotelModel;

    return Scaffold(
      body: Stack(
        children: [
          // Background image
          Positioned.fill(
            child: hotel.hotelImage.isNotEmpty
                ? Image.network(
                    hotel.hotelImage,
                    fit: BoxFit.cover,
                    loadingBuilder: (context, child, loadingProgress) {
                      if (loadingProgress == null) return child;
                      return Center(
                        child: CircularProgressIndicator(
                          value: loadingProgress.expectedTotalBytes != null
                              ? loadingProgress.cumulativeBytesLoaded /
                                  (loadingProgress.expectedTotalBytes ?? 1)
                              : null,
                        ),
                      );
                    },
                    errorBuilder: (context, error, stackTrace) {
                      return ImageHelper.loadFromAsset(
                        AssetHelper.hotel1,
                        fit: BoxFit.cover,
                      );
                    },
                  )
                : ImageHelper.loadFromAsset(
                    AssetHelper.hotel1,
                    fit: BoxFit.cover,
                  ),
          ),

          // Back button
          Positioned(
            top: size.height * 0.05,
            left: size.width * 0.05,
            child: _buildIconButton(
              icon: FontAwesomeIcons.arrowLeft,
              onTap: () => Navigator.pop(context),
            ),
          ),

          // Favorite button
          Positioned(
            top: size.height * 0.05,
            right: size.width * 0.05,
            child: _buildIconButton(
              icon: FontAwesomeIcons.solidHeart,
              iconColor: Colors.red,
              onTap: () {},
            ),
          ),

          // Content
          DraggableScrollableSheet(
            initialChildSize: 0.3,
            maxChildSize: 0.9,
            minChildSize: 0.3,
            builder: (context, scrollController) {
              return Container(
                padding: EdgeInsets.symmetric(horizontal: size.width * 0.05),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(
                    top: Radius.circular(size.width * 0.1),
                  ),
                ),
                child: Column(
                  children: [
                    // Drag handle
                    Container(
                      margin: EdgeInsets.only(top: size.height * 0.02),
                      height: size.height * 0.005,
                      width: size.width * 0.15,
                      decoration: BoxDecoration(
                        color: Colors.black,
                        borderRadius: BorderRadius.circular(size.width * 0.02),
                      ),
                    ),
                    SizedBox(height: size.height * 0.02),

                    // Scrollable content
                    Expanded(
                      child: ListView(
                        controller: scrollController,
                        children: [
                          _buildTitleAndPrice(hotel, size),
                          SizedBox(height: size.height * 0.02),
                          _buildLocation(hotel, size),
                          SizedBox(height: size.height * 0.02),
                          _buildRating(hotel, size),
                          SizedBox(height: size.height * 0.02),
                          _buildSectionTitle('Information', size),
                          SizedBox(height: size.height * 0.01),
                          Text(
                            hotel.describe,
                            style: TextStyle(
                              color: ColorPalette.subTitleColor,
                              fontSize: size.width * 0.04,
                            ),
                          ),
                          SizedBox(height: size.height * 0.02),
                          _isLoadingServices
                              ? Center(child: CircularProgressIndicator())
                              : _services.isEmpty
                                  ? Text('No services available.')
                                  : SizedBox(
                                      height: 200,
                                      child: ListView.builder(
                                        scrollDirection: Axis.horizontal,
                                        itemCount: _services.length,
                                        itemBuilder: (context, index) {
                                          final service = _services[index];
                                          return Container(
                                            width: 140,
                                            margin: const EdgeInsets.symmetric(
                                                horizontal: 8),
                                            padding: const EdgeInsets.all(12),
                                            decoration: BoxDecoration(
                                              border: Border.all(
                                                  color: Colors.grey.shade300),
                                              borderRadius:
                                                  BorderRadius.circular(12),
                                            ),
                                            child: Column(
                                              children: [
                                                service.hinhAnh != null &&
                                                        service
                                                            .hinhAnh!.isNotEmpty
                                                    ? Image.network(
                                                        '${Config.baseImageURL}/${service.hinhAnh}',
                                                        width: 80,
                                                        height: 80,
                                                        fit: BoxFit.cover,
                                                        loadingBuilder: (context,
                                                            child,
                                                            loadingProgress) {
                                                          if (loadingProgress ==
                                                              null)
                                                            return child;
                                                          return Center(
                                                            child:
                                                                CircularProgressIndicator(
                                                              value: loadingProgress
                                                                          .expectedTotalBytes !=
                                                                      null
                                                                  ? loadingProgress
                                                                          .cumulativeBytesLoaded /
                                                                      (loadingProgress
                                                                              .expectedTotalBytes ??
                                                                          1)
                                                                  : null,
                                                            ),
                                                          );
                                                        },
                                                        errorBuilder: (context,
                                                            error, stackTrace) {
                                                          return ImageHelper
                                                              .loadFromAsset(
                                                            AssetHelper.hotel1,
                                                            width: 80,
                                                            height: 80,
                                                            fit: BoxFit.cover,
                                                          );
                                                        },
                                                      )
                                                    : ImageHelper.loadFromAsset(
                                                        AssetHelper.hotel1,
                                                        width: 80,
                                                        height: 80,
                                                        fit: BoxFit.cover,
                                                      ),
                                                const SizedBox(height: 8),
                                                Text(
                                                  service.tenDichVu,
                                                  style: TextStyle(
                                                      fontWeight:
                                                          FontWeight.bold),
                                                  maxLines: 1,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  textAlign: TextAlign.center,
                                                ),
                                                Text(
                                                  service.moTa,
                                                  style: TextStyle(
                                                      fontSize: 12,
                                                      color: Colors.grey[600]),
                                                  maxLines: 2,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  textAlign: TextAlign.center,
                                                ),
                                                Text(
                                                  '\$${service.gia.toStringAsFixed(2)}',
                                                  style: TextStyle(
                                                      color: Colors.green),
                                                ),
                                              ],
                                            ),
                                          );
                                        },
                                      ),
                                    ),
                          SizedBox(height: 16),
                          ElevatedButton(
                            onPressed: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (context) => DanhGiaScreen(
                                      danhGiaList: _danhGiaList,
                                      idKhachSan: widget.hotelModel.id),
                                ),
                              );
                            },
                            child: Text("Xem đánh giá"),
                          ),
                          SizedBox(height: size.height * 0.02),
                          _buildSectionTitle('Location', size),
                          SizedBox(height: size.height * 0.01),
                          Text(hotel.location),
                          SizedBox(height: size.height * 0.02),
                          _isMapExpanded
                              ? ClipRRect(
                                  borderRadius: BorderRadius.circular(16),
                                  child: SizedBox(
                                    height: size.height * 0.3,
                                    child: GoogleMap(
                                      initialCameraPosition: CameraPosition(
                                        target:
                                            LatLng(hotel.viDo, hotel.kinhDo),
                                        zoom: 14,
                                      ),
                                      markers: {
                                        Marker(
                                          markerId: MarkerId(hotel.id),
                                          position:
                                              LatLng(hotel.viDo, hotel.kinhDo),
                                          infoWindow: InfoWindow(
                                              title: hotel.hotelName),
                                        ),
                                      },
                                      zoomControlsEnabled: false,
                                      myLocationButtonEnabled: false,
                                    ),
                                  ),
                                )
                              : GestureDetector(
                                  onTap: () {
                                    setState(() {
                                      _isMapExpanded = true;
                                    });
                                  },
                                  child: Container(
                                    padding: EdgeInsets.all(12),
                                    decoration: BoxDecoration(
                                      border: Border.all(
                                          color: Colors.grey.shade300),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Row(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        Icon(Icons.map,
                                            color: Colors.blue, size: 24),
                                        SizedBox(width: 8),
                                        Text(
                                          'Xem bản đồ',
                                          style: TextStyle(
                                            fontSize: size.width * 0.04,
                                            color: Colors.blue,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                          SizedBox(height: size.height * 0.02),
                          _buildSectionTitle('Available Rooms', size),
                          SizedBox(height: size.height * 0.01),
                          FutureBuilder<List<Room>>(
                            future: _roomsFuture,
                            builder: (context, roomsSnapshot) {
                              if (roomsSnapshot.connectionState !=
                                  ConnectionState.done) {
                                return const Center(
                                    child: CircularProgressIndicator());
                              }
                              if (roomsSnapshot.hasError ||
                                  !roomsSnapshot.hasData ||
                                  roomsSnapshot.data!.isEmpty) {
                                return const Center(
                                    child: Text('No rooms available.'));
                              }

                              final rooms = roomsSnapshot.data!;

                              return FutureBuilder<HotelModel>(
                                future: _hotelFuture,
                                builder: (context, hotelSnapshot) {
                                  if (hotelSnapshot.connectionState !=
                                      ConnectionState.done) {
                                    return const Center(
                                        child: CircularProgressIndicator());
                                  }
                                  if (hotelSnapshot.hasError ||
                                      hotelSnapshot.data == null) {
                                    return const Center(
                                        child:
                                            Text('Failed to load hotel info.'));
                                  }

                                  final hotel = hotelSnapshot.data!;

                                  return FutureBuilder<List<DateTime>>(
                                    future: _bookedDatesFuture,
                                    builder: (context, bookedDatesSnapshot) {
                                      if (bookedDatesSnapshot.connectionState !=
                                          ConnectionState.done) {
                                        return const Center(
                                            child: CircularProgressIndicator());
                                      }
                                      if (bookedDatesSnapshot.hasError ||
                                          bookedDatesSnapshot.data == null) {
                                        return const Center(
                                            child: Text(
                                                'Failed to load booked dates.'));
                                      }

                                      final bookedDates =
                                          bookedDatesSnapshot.data!;

                                      return ListView.builder(
                                        shrinkWrap: true,
                                        physics:
                                            const NeverScrollableScrollPhysics(),
                                        itemCount: rooms.length,
                                        itemBuilder: (context, index) {
                                          return Padding(
                                            padding: const EdgeInsets.only(
                                                bottom: 12),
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
                          SizedBox(height: size.height * 0.04),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildIconButton({
    required IconData icon,
    required VoidCallback onTap,
    Color iconColor = Colors.black,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: const BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
        ),
        child: Icon(icon, color: iconColor),
      ),
    );
  }

  Widget _buildTitleAndPrice(HotelModel hotel, Size size) {
    return Row(
      children: [
        Expanded(
          child: Text(
            hotel.hotelName,
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: size.width * 0.05,
            ),
          ),
        ),
        Text(
          '\$${hotel.price}/night',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: size.width * 0.05,
          ),
        ),
      ],
    );
  }

  Widget _buildLocation(HotelModel hotel, Size size) {
    return Row(
      children: [
        Icon(Icons.location_on, color: Colors.red),
        SizedBox(width: size.width * 0.02),
        Expanded(
          child: Text(
            hotel.location,
            style: TextStyle(fontSize: size.width * 0.04),
          ),
        ),
      ],
    );
  }

  Widget _buildRating(HotelModel hotel, Size size) {
    return Row(
      children: [
        ImageHelper.loadFromAsset(
          AssetHelper.icoStar,
          width: size.width * 0.05,
        ),
        SizedBox(width: size.width * 0.02),
        Text('${hotel.star}/5'),
        Text(
          ' (${hotel.numberOfReview} reviews)',
          style: TextStyle(color: ColorPalette.subTitleColor),
        ),
      ],
    );
  }

  Widget _buildSectionTitle(String title, Size size) {
    return Text(
      title,
      style: TextStyle(
        fontWeight: FontWeight.bold,
        fontSize: size.width * 0.05,
      ),
    );
  }
}
