import 'dart:io';

import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:socket_io_client/socket_io_client.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'package:intl/intl.dart';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/Data/model/Yatch_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/core/constants/color_constants.dart';
import 'package:travel_app/core/constants/dismension_constants.dart';
import 'package:travel_app/helpers/asset_helper.dart';
import 'package:travel_app/helpers/image_helper.dart';
import 'package:travel_app/representation/screen/CarRental_screen.dart';
import 'package:travel_app/representation/screen/CombinedHotelBooking_Screen.dart';
import 'package:travel_app/representation/screen/Notification_screen.dart';
import 'package:travel_app/representation/screen/car_detail_screen.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';
import 'package:travel_app/representation/screen/SamtenHills_screen.dart';
import 'package:travel_app/representation/screen/TourList_screen.dart';
import 'package:travel_app/representation/screen/cruiseDetail_screen.dart';
import 'package:travel_app/representation/screen/cruise_Screen.dart';
import 'package:travel_app/representation/screen/explore_screen.dart';
import 'package:travel_app/representation/screen/flight_search_screen.dart';
import 'package:travel_app/representation/screen/account_screen.dart';
import 'package:travel_app/representation/screen/booking_screen.dart';
import 'package:travel_app/representation/screen/hotel_detail_screen.dart';
import 'package:travel_app/representation/widgets/app_bar_container.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

// Assuming these models exist in your project
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';

// Fetch methods (as provided)
class DataService {
  static Future<List<TourModel>> fetchRandomTours() async {
    final response = await http.get(Uri.parse('${Config.apiURL}/tours/random'));
    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return List<TourModel>.from(data.map((json) => TourModel.fromJson(json)));
    } else {
      throw Exception(
          'Không thể lấy danh sách tour ngẫu nhiên: ${response.statusCode}');
    }
  }

  static Future<List<HotelModel>> fetchRandomKhachSan() async {
    final response =
        await http.get(Uri.parse('${Config.apiURL}/khachsan/random'));
    if (response.statusCode == 200) {
      final List<dynamic> data = json.decode(response.body);
      return data.map((json) => HotelModel.fromJson(json)).toList();
    } else {
      throw Exception(
          'Không thể tải danh sách khách sạn ngẫu nhiên: ${response.statusCode}');
    }
  }

  static Future<List<DuThuyen>> fetchRandomDuThuyen() async {
    final response =
        await http.get(Uri.parse('${Config.apiURL}/duthuyen/random'));
    if (response.statusCode == 200) {
      final List<dynamic> data = json.decode(response.body);
      return data.map((json) => DuThuyen.fromJson(json)).toList();
    } else {
      throw Exception(
          'Không thể tải danh sách du thuyền: ${response.statusCode}');
    }
  }

  static Future<List<dynamic>> getRandomCars() async {
    final response = await http.get(Uri.parse('${Config.apiURL}/car/random'));
    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception(
          'Không thể lấy danh sách xe ngẫu nhiên: ${response.statusCode}');
    }
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);
  static const String routeName = '/home_screen';

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<dynamic> randomItems = [];
  bool isLoading = true;
  String errorMessage = '';
  int _selectedIndex = 0;
  bool showAllCategories = false;
  String? _userName;
  final TextEditingController _searchController = TextEditingController();
  List<Map<String, dynamic>> _planResults = [];
  bool _isLoadingPlan = false;
  String _aiErrorMessage = '';
  Map<String, dynamic>? _plannedData;
  late IO.Socket socket;
  int unreadCount = 0;
  List<Map<String, dynamic>> notifications = [];
  @override
  void initState() {
    super.initState();
    _fetchRandomItems();
    _loadUserName();
    _loadNotifications(); // Load thông báo từ local

    socket = IO.io("http://10.0.2.2:3000", <String, dynamic>{
      "transports": ["websocket"],
      "autoConnect": false,
    });

    socket.onConnect((_) async {
      print("Đã kết nối đến socket server tại http://10.0.2.2:3000");

      final prefs = await SharedPreferences.getInstance();
      final userId = prefs.getString("userId");
      if (userId != null) {
        socket.emit("join", userId);
        print(" Đã emit 'join' với userId: $userId");
      }
    });

    socket.onDisconnect((_) => print("Mất kết nối với socket server"));
    socket.onConnectError((e) => print("Lỗi khi kết nối socket: $e"));
    socket.onError((e) => print(" Lỗi socket chung: $e"));

    // Nhận khi đơn đặt phòng được chấp nhận
    socket.on("booking_approved", (data) async {
      print("Đã nhận dữ liệu booking_approved: $data");

      setState(() {
        unreadCount++;
        notifications.add({
          "title": data["title"],
          "message": data["message"],
          "bookingId": data["bookingId"],
          "read": false,
        });
      });

      await _saveNotifications(); // Lưu sau khi thêm
    });

    // Nhận khi đơn đặt phòng bị từ chối
    socket.on("booking_rejected", (data) async {
      print("Đã nhận dữ liệu booking_rejected: $data");

      setState(() {
        unreadCount++;
        notifications.add({
          "title": data["title"],
          "message": data["message"],
          "bookingId": data["bookingId"],
          "read": false,
        });
      });

      await _saveNotifications(); // Lưu sau khi thêm
    });

    socket.connect();
  }

  Future<void> _saveNotifications() async {
    final prefs = await SharedPreferences.getInstance();
    final encoded = jsonEncode(notifications);
    await prefs.setString("notifications", encoded);
  }

  Future<void> _loadNotifications() async {
    final prefs = await SharedPreferences.getInstance();
    final stored = prefs.getString("notifications");
    if (stored != null) {
      final decoded = jsonDecode(stored);
      setState(() {
        notifications = List<Map<String, dynamic>>.from(decoded);
        unreadCount = notifications.where((n) => !n["read"]).length;
      });
    }
  }

  Future<void> _loadUserName() async {
    final prefs = await SharedPreferences.getInstance();
    final name = prefs.getString('name');
    print('Tên người dùng lấy từ SharedPreferences: $name');

    setState(() {
      _userName = name ?? 'bạn';
    });
  }

  Future<void> _fetchRandomItems() async {
    try {
      // Fetch all random data concurrently
      final results = await Future.wait([
        DataService.fetchRandomTours(),
        DataService.fetchRandomKhachSan(),
        DataService.fetchRandomDuThuyen(),
        DataService.getRandomCars(),
      ]);

      List<TourModel> tours = results[0] as List<TourModel>;
      List<HotelModel> hotels = results[1] as List<HotelModel>;
      List<DuThuyen> cruises = results[2] as List<DuThuyen>;
      List<dynamic> cars = results[3] as List<dynamic>;

      // Interleave the items
      List<dynamic> interleavedItems = [];
      int maxLength = [tours.length, hotels.length, cruises.length, cars.length]
          .reduce((a, b) => a > b ? a : b);

      for (int i = 0; i < maxLength; i++) {
        if (i < tours.length) interleavedItems.add(tours[i]);
        if (i < hotels.length) interleavedItems.add(hotels[i]);
        if (i < cruises.length) interleavedItems.add(cruises[i]);
        if (i < cars.length) interleavedItems.add(cars[i]);
      }

      setState(() {
        randomItems = interleavedItems;
        isLoading = false;
      });
    } catch (e) {
      setState(() {
        errorMessage = e.toString();
        isLoading = false;
      });
    }
  }

  void _onItemTapped(int index) async {
    if (index == _selectedIndex) return;

    setState(() {
      _selectedIndex = index;
    });

    switch (index) {
      case 0: // Trang chủ
        Navigator.pushReplacementNamed(context, HomeScreen.routeName);
        break;

      case 1: // Khám phá
        Navigator.pushNamed(context, ExploreScreen.routeName);
        break;

      case 2: // Đơn đặt
        final prefs = await SharedPreferences.getInstance();
        final token = prefs.getString('token');
        if (token != null) {
          Navigator.push(
            context,
            MaterialPageRoute(
                builder: (context) => BookingScreen(token: token)),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Bạn cần đăng nhập để xem đơn đặt')),
          );
        }
        break;

      case 3: // Tài khoản
        Navigator.pushNamed(context, AccountScreen.routeName);
        break;
    }
  }

  Future<void> _searchTrip() async {
    final input = _searchController.text.trim();
    if (input.isEmpty) return;

    setState(() {
      _isLoadingPlan = true;
      _aiErrorMessage = '';
      _planResults = [];
      _plannedData = null; // Lưu dữ liệu planned đầy đủ
    });

    try {
      final response = await http.post(
        Uri.parse('${Config.apiURL}/ai/auto-plan'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'userInput': input}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        print('[LOG] Phản hồi từ API: $data'); // log toàn bộ phản hồi

        if (data is Map<String, dynamic> && data['planned'] != null) {
          final plannedData = data['planned'];
          final itinerary = plannedData?['itinerary'];

          print('[LOG] Lịch trình trả về: $itinerary'); // log riêng lịch trình

          setState(() {
            _plannedData = plannedData; // Lưu toàn bộ thông tin kế hoạch
            _planResults = itinerary != null && itinerary is List
                ? List<Map<String, dynamic>>.from(itinerary)
                : [];
            _aiErrorMessage = (itinerary == null || itinerary.isEmpty)
                ? 'Không có lịch trình chi tiết từ hệ thống.'
                : '';
          });
        } else {
          print(
              '[LOG] Dữ liệu "planned" không hợp lệ hoặc thiếu'); // log lỗi planned
          setState(() {
            _aiErrorMessage =
                data['message'] ?? 'Phản hồi không hợp lệ từ máy chủ.';
          });
        }
      } else {
        print('[LOG] Mã lỗi HTTP: ${response.statusCode}'); // log lỗi HTTP
        setState(() {
          _aiErrorMessage = 'Máy chủ phản hồi lỗi: ${response.statusCode}';
        });
      }
    } catch (e, stackTrace) {
      print('[LOG] Lỗi ngoại lệ: $e');
      print(
          '[LOG] StackTrace: $stackTrace'); // log stack trace để debug sâu hơn
      setState(() {
        _aiErrorMessage = 'Đã xảy ra lỗi khi kết nối: $e';
      });
    } finally {
      setState(() {
        _isLoadingPlan = false;
      });
    }
  }

  Widget _buildPlanResults(BuildContext context) {
    if (_isLoadingPlan) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_aiErrorMessage.isNotEmpty) {
      return Padding(
        padding: const EdgeInsets.all(kDefaultPadding),
        child: Text(
          _aiErrorMessage,
          style: const TextStyle(color: Colors.red),
        ),
      );
    }

    if (_planResults.isEmpty) {
      return Padding(
        padding: const EdgeInsets.all(kDefaultPadding),
        child: const Text(
          'Không có lịch trình. Vui lòng thử lại với yêu cầu khác.',
          style: TextStyle(color: Colors.grey),
        ),
      );
    }

    // Định dạng tiền tệ VND
    final vndFormat =
        NumberFormat.currency(locale: 'vi_VN', symbol: 'đ', decimalDigits: 0);

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: kDefaultPadding),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '🧠 Gợi ý lịch trình AI',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 2),

          // Lịch trình từng ngày
          ListView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: _planResults.length,
            itemBuilder: (context, index) {
              final item = _planResults[index];
              final day = item['day'];
              final activities = List<String>.from(item['activities'] ?? []);

              return Card(
                elevation: 2,
                margin: const EdgeInsets.symmetric(vertical: 6),
                child: Padding(
                  padding: const EdgeInsets.all(12.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Ngày $day',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      ...activities.map((activity) => Padding(
                            padding: const EdgeInsets.only(bottom: 4),
                            child: Text('• $activity'),
                          )),
                    ],
                  ),
                ),
              );
            },
          ),

          const SizedBox(height: 16),

          if (_plannedData?['selected_hotel'] != null) ...[
            Text(
              '🏨 Khách sạn đề xuất:',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            GestureDetector(
              onTap: () {
                final hotelModel =
                    HotelModel.fromJson(_plannedData!['selected_hotel']);

                final startDateRaw = _plannedData!['startDate'];
                final endDateRaw = _plannedData!['endDate'];

                // Parse ngày hoặc fallback là ngày hiện tại
                final startDate = startDateRaw is DateTime
                    ? startDateRaw
                    : DateTime.tryParse(startDateRaw ?? '') ?? DateTime.now();

                final endDate = endDateRaw is DateTime
                    ? endDateRaw
                    : DateTime.tryParse(endDateRaw ?? '') ??
                        DateTime.now().add(const Duration(days: 1));

                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => HotelDetailScreen(
                      hotelModel: hotelModel,
                      startDate: startDate,
                      endDate: endDate,
                    ),
                  ),
                );
              },
              child: Card(
                child: ListTile(
                  leading: Image.network(
                    '${Config.apiURLIMG}${_plannedData!['selected_hotel']['hinhAnh']}',
                    width: 60,
                    height: 60,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) =>
                        const Icon(Icons.hotel),
                  ),
                  title: Text(_plannedData!['selected_hotel']['tenKS']),
                  subtitle: Text(_plannedData!['selected_hotel']['diaChi']),
                  trailing: Text(
                    '${vndFormat.format(_plannedData!['selected_hotel']['gia'])}/đêm',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ),
          ], 

          if (_plannedData?['selected_car'] != null) ...[
            Text(
              '🚗 Xe đề xuất:',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Card(
              child: InkWell(
                onTap: () {
                  final carData = _plannedData!['selected_car'];
                  Navigator.pushNamed(
                    context,
                    CarDetailScreen.routeName,
                    arguments: {
                      'car': carData,
                      'startDate': _plannedData!['startDate'],
                      'endDate': _plannedData!['endDate'],
                      'pickupLocation': _plannedData!['pickupLocation'],
                      'numberOfGuests': _plannedData!['numberOfGuests'],
                    },
                  );
                },
                child: ListTile(
                  leading: Builder(
                    builder: (_) {
                      final String imagePath =
                          _plannedData!['selected_car']['hinhAnh'] ?? '';
                      final String imageUrl =
                          imagePath.isNotEmpty && imagePath.startsWith('http')
                              ? imagePath
                              : '${Config.apiURLIMG}$imagePath';
                      return Image.network(
                        imageUrl,
                        width: 60,
                        height: 60,
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) =>
                            const Icon(Icons.directions_car),
                      );
                    },
                  ),
                  title: Text(_plannedData!['selected_car']['tenXe'] ?? ''),
                  subtitle: Text(
                      'Loại: ${_plannedData!['selected_car']['loaiXe'] ?? ''}'),
                  trailing: Text(
                    '${vndFormat.format(_plannedData!['selected_car']['giaTheoNgay'] ?? 0)}/ngày',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            )
          ],

          if (_plannedData?['selected_tour'] != null) ...[
            Text(
              '🧳 Tour đề xuất:',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Card(
              child: ListTile(
                leading: Image.network(
                  '${Config.baseImageURL}/${_plannedData!['selected_tour']['hinhAnh']}',
                  width: 60,
                  height: 60,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) =>
                      const Icon(Icons.map),
                ),
                title: Text(_plannedData!['selected_tour']['tenTour']),
                subtitle: Text(_plannedData!['selected_tour']['moTa']),
                trailing: Text(
                  '${vndFormat.format(_plannedData!['selected_tour']['gia'])}',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ),
          ],

          if (_plannedData?['selected_schedule'] != null) ...[
            Text(
              '🛳️ Vé du thuyền đề xuất:',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Card(
              child: ListTile(
                leading: Image.network(
                  '${Config.baseImageURL}/${_plannedData!['selected_schedule']['duThuyen']['hinhAnh']}',
                  width: 60,
                  height: 60,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) =>
                      const Icon(Icons.directions_boat),
                ),
                title: Text(_plannedData!['selected_schedule']['duThuyen']
                    ['tenDuThuyen']),
                subtitle: Text(
                  'Thời gian: ${_plannedData!['selected_schedule']['gioKhoiHanh']} - ${_plannedData!['selected_schedule']['gioKetThuc']}',
                ),
                trailing: Text(
                  '${vndFormat.format(_plannedData!['selected_schedule']['giaVe'])}',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ),
          ],

          // Thêm phần hiển thị chi phí dự kiến
          if (_plannedData?['total_cost'] != null) ...[
            const SizedBox(height: 16),
            Text(
              '💰 Chi phí dự kiến:',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12.0),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Tổng chi phí:',
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                    Text(
                      vndFormat.format(_plannedData!['total_cost']),
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Colors.green,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ] else ...[
            const SizedBox(height: 16),
            const Text(
              '💰 Chi phí dự kiến: Chưa được tính toán',
              style: TextStyle(color: Colors.grey),
            ),
          ],

          const SizedBox(height: kDefaultPadding),
        ],
      ),
    );
  }

  Widget _buildItemCategory(
      String title, String iconPath, Color color, VoidCallback onTap) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: ImageHelper.loadFromAsset(
                iconPath,
                width: 32,
                height: 32,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              title,
              style: const TextStyle(fontSize: 12),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }

  // Placeholder widget for rendering items (implement these based on your design)
  Widget _buildItemWidget(dynamic item) {
    if (item is TourModel) {
      return TourItemWidget(tour: item);
    } else if (item is HotelModel) {
      return HotelItemWidget(
        hotel: item,
        startDate: DateTime.now(),
        endDate: DateTime.now().add(const Duration(days: 1)),
      );
    } else if (item is DuThuyen) {
      return CruiseItemWidget(cruise: item);
    } else {
      return CarItemWidget(car: CarItem.fromJson(item));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: AppBarContainerWidget(
        title: Padding(
          padding: const EdgeInsets.symmetric(horizontal: kDefaultPadding),
          child: Row(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Hi ${_userName ?? ''}!',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 20,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: kMediumPadding),
                  const Text(
                    'Bạn muốn đi đâu!',
                    style: TextStyle(
                      fontSize: 14,
                      color:
                          Colors.white70, // màu trắng mờ dễ đọc trên nền xanh
                    ),
                  ),
                ],
              ),
              const Spacer(),
              GestureDetector(
                onTap: () async {
                  final result = await Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) =>
                          NotificationScreen(notifications: notifications),
                    ),
                  );

                  if (result == true) {
                    // Load lại từ SharedPreferences sau khi trở về
                    final prefs = await SharedPreferences.getInstance();
                    final stored = prefs.getString('notifications');
                    if (stored != null) {
                      final decoded = jsonDecode(stored);
                      final allNotifs =
                          List<Map<String, dynamic>>.from(decoded);
                      setState(() {
                        notifications = allNotifs;
                        unreadCount =
                            allNotifs.where((n) => n['read'] == false).length;
                      });
                    }
                  }
                },
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(
                      FontAwesomeIcons.bell,
                      size: 32,
                      color: Colors.white,
                    ),
                    if (unreadCount > 0)
                      Positioned(
                        top: -4,
                        right: -4,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 6, vertical: 2),
                          decoration: const BoxDecoration(
                            color: Colors.red,
                            shape: BoxShape.circle,
                          ),
                          constraints:
                              const BoxConstraints(minWidth: 20, minHeight: 20),
                          child: Text(
                            '$unreadCount',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: kTopPadding),
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(kItemPadding),
                  color: Colors.white,
                ),
                child: GestureDetector(
                  onTap: () async {
                    final prefs = await SharedPreferences.getInstance();
                    final token = prefs.getString('token');
                    if (token != null) {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => CartScreen(token: token),
                        ),
                      );
                    } else {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                            content:
                                Text('Vui lòng đăng nhập để xem giỏ hàng')),
                      );
                      Navigator.pushNamed(context, '/login_screen');
                    }
                  },
                  child: const Center(
                    child: Icon(
                      Icons.shopping_cart,
                      size: 30,
                      color: Colors.black,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        child: SingleChildScrollView(
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(kDefaultPadding),
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(kItemPadding),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black12,
                        blurRadius: 8,
                        offset: Offset(0, 2),
                      ),
                    ],
                  ),
                  child: TextField(
                    controller: _searchController,
                    onSubmitted: (value) => _searchTrip(),
                    decoration: InputDecoration(
                      hintText: 'Nhập địa điểm (ví dụ: Đà Lạt)',
                      border: InputBorder.none,
                      prefixIcon: GestureDetector(
                        onTap: _searchTrip,
                        child: Padding(
                          padding: const EdgeInsets.all(kTopPadding),
                          child: Icon(
                            FontAwesomeIcons.magnifyingGlass,
                            color: Colors.black54,
                            size: kDefaultPadding,
                          ),
                        ),
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: kItemPadding,
                        vertical: kItemPadding / 1.5,
                      ),
                    ),
                  ),
                ),
              ),
              _buildPlanResults(context),
              Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: kDefaultPadding),
                child: Row(
                  children: [
                    _buildItemCategory(
                      'Khách sạn',
                      AssetHelper.icoHotels,
                      const Color(0xffFE9C5E),
                      () => Navigator.of(context)
                          .pushNamed(CombinedHotelBookingScreen.routeName),
                    ),
                    const SizedBox(width: kDefaultPadding),
                    _buildItemCategory(
                      'Chuyến bay',
                      AssetHelper.icoPlane,
                      const Color(0xffF77777),
                      () => Navigator.of(context)
                          .pushNamed(FlightSearchScreen.routeName),
                    ),
                    const SizedBox(width: kDefaultPadding),
                    _buildItemCategory(
                      'Tất cả',
                      AssetHelper.icoHotelPlane,
                      const Color(0xff3EC8BC),
                      () {
                        setState(() {
                          showAllCategories = !showAllCategories;
                        });
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: kDefaultPadding),
              if (showAllCategories)
                Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          _buildItemCategory(
                            'Tìm chuyến bay',
                            AssetHelper.icoPlane,
                            const Color(0xff0284C7),
                            () => Navigator.of(context)
                                .pushNamed(FlightSearchScreen.routeName),
                          ),
                          _buildItemCategory(
                            'Tìm khách sạn',
                            AssetHelper.icoHotels,
                            const Color(0xff1E40AF),
                            () => Navigator.of(context).pushNamed(
                                CombinedHotelBookingScreen.routeName),
                          ),
                          _buildItemCategory(
                            'Hoạt động du lịch',
                            AssetHelper.icoActivities,
                            const Color(0xffE11D48),
                            () {},
                          ),
                          _buildItemCategory(
                            'Vé xe khách',
                            AssetHelper.icoBus,
                            const Color(0xff15803D),
                            () {},
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          _buildItemCategory(
                            'Du thuyền',
                            AssetHelper.icoCruise,
                            const Color(0xffEA580C),
                            () => Navigator.pushNamed(
                                context, CruiseScreen.routeName),
                          ),
                          _buildItemCategory(
                            'Combo tiết kiệm',
                            AssetHelper.icoHotelPlane,
                            const Color(0xff9333EA),
                            () {},
                          ),
                          _buildItemCategory(
                            'Tour',
                            AssetHelper.icoTour,
                            const Color(0xffBE123C),
                            () => Navigator.pushNamed(
                                context, TourListScreen.routeName),
                          ),
                          _buildItemCategory(
                            'Thuê xe',
                            AssetHelper.icoCar,
                            const Color(0xff0EA5E9),
                            () => Navigator.pushNamed(
                                context, CarRentalScreen.routeName),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: kDefaultPadding / 2),
                child: Row(
                  children: [
                    Text(
                      'Gợi ý ngẫu nhiên',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: kMediumPadding / 3),
              Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: kDefaultPadding),
                child: Column(
                  children: [
                    if (isLoading)
                      const Center(child: CircularProgressIndicator())
                    else if (errorMessage.isNotEmpty)
                      Center(child: Text('Error: $errorMessage'))
                    else
                      GridView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        gridDelegate:
                            const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          crossAxisSpacing: kDefaultPadding,
                          mainAxisSpacing: kDefaultPadding,
                          childAspectRatio: 0.8,
                        ),
                        itemCount: randomItems.length,
                        itemBuilder: (context, index) {
                          return _buildItemWidget(randomItems[index]);
                        },
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: ColorPalette.primaryColor,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'Trang chủ'),
          BottomNavigationBarItem(icon: Icon(Icons.explore), label: 'Khám phá'),
          BottomNavigationBarItem(
              icon: Icon(Icons.book_online), label: 'Đơn đặt'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Tài khoản'),
        ],
      ),
    );
  }
}

class TourItemWidget extends StatelessWidget {
  final TourModel tour;
  const TourItemWidget({Key? key, required this.tour}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final String baseUrl = Config.apiURLIMG;
    final String imagePath = tour.image ?? '';
    final String fullImageUrl =
        imagePath.startsWith('http') ? imagePath : '$baseUrl$imagePath';

    return GestureDetector(
      onTap: () {
        Navigator.pushNamed(
          context,
          SamtenHillsScreen.routeName,
          arguments: tour,
        );
      },
      child: Card(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ClipRRect(
              borderRadius:
                  const BorderRadius.vertical(top: Radius.circular(12)),
              child: Image.network(
                fullImageUrl,
                height: 120,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Image.network(
                  'https://via.placeholder.com/300',
                  height: 120,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(height: 4),
            Flexible(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8.0),
                child: Text(
                  tour.tourName ?? 'Tour',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                  overflow: TextOverflow.ellipsis,
                  maxLines: 1,
                  textAlign: TextAlign.center,
                ),
              ),
            ),
            const SizedBox(height: 4),
          ],
        ),
      ),
    );
  }
}

class HotelItemWidget extends StatelessWidget {
  final HotelModel hotel;
  final DateTime startDate;
  final DateTime endDate;

  const HotelItemWidget({
    Key? key,
    required this.hotel,
    required this.startDate,
    required this.endDate,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final String baseUrl = Config.apiURLIMG;
    final String imageUrl =
        hotel.hotelImage != null && hotel.hotelImage.toString().isNotEmpty
            ? (hotel.hotelImage.toString().startsWith('http')
                ? hotel.hotelImage
                : '$baseUrl${hotel.hotelImage}')
            : 'https://via.placeholder.com/300';

    return InkWell(
      onTap: () {
        Navigator.pushNamed(
          context,
          HotelDetailScreen.routeName,
          arguments: {
            'hotelModel': hotel,
            'startDate': startDate,
            'endDate': endDate,
          },
        );
      },
      child: Card(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ClipRRect(
              borderRadius:
                  const BorderRadius.vertical(top: Radius.circular(12)),
              child: Image.network(
                imageUrl,
                height: 120,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Image.network(
                  'https://via.placeholder.com/300',
                  height: 120,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(height: 4),
            Flexible(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8.0),
                child: Text(
                  hotel.hotelName ?? 'Hotel',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                  overflow: TextOverflow.ellipsis,
                  maxLines: 1,
                  textAlign: TextAlign.center,
                ),
              ),
            ),
            const SizedBox(height: 4),
          ],
        ),
      ),
    );
  }
}

class CruiseItemWidget extends StatelessWidget {
  final DuThuyen cruise;

  const CruiseItemWidget({Key? key, required this.cruise}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final String baseUrl = Config.apiURLIMG;
    final String firstImage = cruise.hinhAnh != null &&
            cruise.hinhAnh!.isNotEmpty &&
            cruise.hinhAnh!.first.toString().isNotEmpty
        ? (cruise.hinhAnh!.first.toString().startsWith('http')
            ? cruise.hinhAnh!.first
            : '$baseUrl${cruise.hinhAnh!.first}')
        : '';

    return InkWell(
      onTap: () {
        Navigator.pushNamed(
          context,
          CruiseDetailScreen.routeName,
          arguments: {
            'cruise': cruise,
            'selectedDate': DateTime.now(), // hoặc ngày được chọn
          },
        );
      },
      child: Card(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ClipRRect(
              borderRadius:
                  const BorderRadius.vertical(top: Radius.circular(12)),
              child: firstImage.isNotEmpty
                  ? Image.network(
                      firstImage,
                      height: 120,
                      width: double.infinity,
                      fit: BoxFit.cover,
                      errorBuilder: (context, error, stackTrace) => Container(
                        height: 120,
                        width: double.infinity,
                        color: Colors.grey[300],
                        child: const Icon(Icons.broken_image, size: 40),
                      ),
                    )
                  : Container(
                      height: 120,
                      width: double.infinity,
                      color: Colors.grey[300],
                      child: const Icon(Icons.image_not_supported, size: 40),
                    ),
            ),
            const SizedBox(height: 4),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8.0),
              child: Text(
                cruise.tenDuThuyen ?? 'Du thuyền',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
                overflow: TextOverflow.ellipsis,
                maxLines: 1,
                textAlign: TextAlign.center,
              ),
            ),
            const SizedBox(height: 4),
          ],
        ),
      ),
    );
  }
}

class CarItemWidget extends StatelessWidget {
  final CarItem car;
  const CarItemWidget({Key? key, required this.car}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final String imagePath = car.imagePath ?? '';
    final String imageUrl = imagePath.isNotEmpty && imagePath.startsWith('http')
        ? imagePath
        : '${Config.apiURLIMG}$imagePath';

    return GestureDetector(
      onTap: () {
        Navigator.pushNamed(
          context,
          CarDetailScreen.routeName,
          arguments: {
            'car': car,
            'startDate': DateTime.parse(car.startDate),
            'endDate': DateTime.parse(car.endDate),
            'pickupLocation': car.pickupLocation,
            'numberOfGuests': car.numberOfGuests,
          },
        );
      },
      child: Card(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ClipRRect(
              borderRadius:
                  const BorderRadius.vertical(top: Radius.circular(12)),
              child: Image.network(
                imageUrl,
                height: 120,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Image.network(
                  'https://via.placeholder.com/300',
                  height: 120,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(height: 4),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8.0),
              child: Text(
                car.title ?? 'Không có tên xe',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
                overflow: TextOverflow.ellipsis,
                maxLines: 1,
                textAlign: TextAlign.center,
              ),
            ),
            const SizedBox(height: 4),
          ],
        ),
      ),
    );
  }
}
