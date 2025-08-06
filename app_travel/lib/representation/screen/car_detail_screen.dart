import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/BookingCar_screen.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';
import 'package:travel_app/services/FavoriteRoomService.dart';

class CarDetailScreen extends StatefulWidget {
  static const String routeName = '/car_detail_screen';

  const CarDetailScreen({Key? key}) : super(key: key);

  @override
  State<CarDetailScreen> createState() => _CarDetailScreenState();
}

class _CarDetailScreenState extends State<CarDetailScreen> {
  late CarItem car;
  late DateTime startDate;
  late DateTime endDate;
  late String pickupLocation;
  late int numberOfGuests;

  bool isFavorite = false;
  String? userId;
  String? token;

  bool isDataLoaded = false;

  @override
  void initState() {
    super.initState();
    Future.delayed(Duration.zero, () {
      final args =
          ModalRoute.of(context)!.settings.arguments as Map<String, dynamic>;
      car = args['car'];
      startDate = args['startDate'];
      endDate = args['endDate'];
      pickupLocation = args['pickupLocation'];
      numberOfGuests = args['numberOfGuests'];

      _initUserData();
      setState(() {
        isDataLoaded = true;
      });
    });
  }

  Future<void> _initUserData() async {
    final prefs = await SharedPreferences.getInstance();
    userId = prefs.getString('userId');
    token = prefs.getString('token');

    if (userId != null) {
      await _checkFavoriteStatus();
    }
  }
 @override
void didChangeDependencies() {
  super.didChangeDependencies();

  final args = ModalRoute.of(context)?.settings.arguments;

  if (args != null) {
    try {
      if (args is CarItem) {
        car = args;
      } else if (args is Map<String, dynamic>) {
        car = CarItem.fromJson(args);
      } else {
        throw Exception('Dữ liệu không hợp lệ');
      }
    } catch (e) {
      debugPrint('Lỗi khi xử lý dữ liệu CarItem: $e');
      Navigator.pop(context);
    }
  } else {
    Navigator.pop(context);
  }
}



  Future<void> _checkFavoriteStatus() async {
    try {
      final response = await FavoriteRoomService.getAllFavorites(userId!);
      setState(() {
        isFavorite = response.cars.any((c) => c.id == car.id);
      });
    } catch (e) {
      debugPrint('Error checking favorite status: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Không thể kiểm tra trạng thái giỏ hàng')),
      );
    }
  }

  Future<void> toggleFavorite() async {
    if (userId == null || token == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Vui lòng đăng nhập để sử dụng tính năng này')),
      );
      Navigator.pushNamed(context, '/login_screen');
      return;
    }

    bool result;
    try {
      if (isFavorite) {
        result =
            await FavoriteRoomService.removeCarFromFavorite(userId!, car.id!);
      } else {
        result = await FavoriteRoomService.addCarToFavorite(userId!, car.id!);
      }

      if (result) {
        setState(() {
          isFavorite = !isFavorite;
        });

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(isFavorite
                ? '✅ Đã thêm vào giỏ hàng'
                : '🗑️ Đã xóa khỏi giỏ hàng'),
          ),
        );

        Navigator.pushNamed(
          context,
         CartScreen.routeName,
          arguments: {
            'token': token,
            'pickupLocation': pickupLocation,
            'pickupDate': startDate.toIso8601String(),
            'dropoffDate': endDate.toIso8601String(),
            'numberOfGuests': numberOfGuests,
          },
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Thao tác với giỏ hàng thất bại')),
        );
      }
    } catch (e) {
      debugPrint('Error toggling favorite: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi: ${e.toString()}')),
      );
    }
  }

  String formatDate(DateTime date) {
    return DateFormat('dd/MM/yyyy').format(date);
  }

  @override
  Widget build(BuildContext context) {
    if (!isDataLoaded) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(car.title, style: const TextStyle(fontSize: 18)),
        backgroundColor: Colors.lightBlue,
        actions: [
          IconButton(
            icon: const Icon(Icons.shopping_cart),
            tooltip: 'Xem giỏ hàng',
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
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.network(
                car.imagePath.startsWith('http')
                    ? car.imagePath
                    : '${Config.apiURLIMG}${car.imagePath}',
                height: 220,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Image.network(
                  'https://via.placeholder.com/300',
                  height: 220,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              car.title,
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            const Divider(),
            Wrap(
              spacing: 20,
              runSpacing: 12,
              children: [
                _buildIconText(Icons.event_seat, 'Chỗ ngồi: ${car.seats}'),
                _buildIconText(Icons.work, 'Hành lý: ${car.bags}'),
                _buildIconText(Icons.car_rental, 'Loại xe: ${car.type}'),
                _buildIconText(
                    Icons.person, 'Tài xế: ${car.withDriver ? 'Có' : 'Không'}'),
              ],
            ),
            const SizedBox(height: 20),
            const Divider(),
            _buildInfoTile(Icons.location_on, 'Địa điểm đón', pickupLocation),
            _buildInfoTile(Icons.business, 'Nhà cung cấp', car.provider),
            _buildInfoTile(Icons.access_time, 'Thời lượng thuê',
                '${car.durationHours} giờ'),
            _buildInfoTile(
                Icons.date_range, 'Ngày bắt đầu', formatDate(startDate)),
            _buildInfoTile(
                Icons.date_range, 'Ngày kết thúc', formatDate(endDate)),
            const SizedBox(height: 16),
            Text(
              'Giá mỗi ngày: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(car.price)}',
              style: const TextStyle(
                fontSize: 18,
                color: Colors.deepOrange,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 30),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: isFavorite ? null : toggleFavorite,
                icon: const Icon(Icons.add_shopping_cart),
                label: Text(
                    isFavorite ? 'Đã thêm vào giỏ hàng' : 'Thêm vào giỏ hàng'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  textStyle: const TextStyle(fontSize: 16),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () {
                  Navigator.pushNamed(
                    context,
                    BookingCarScreen.routeName,
                    arguments: {
                      'car': car,
                      'startDate': startDate,
                      'endDate': endDate,
                      'pickupLocation': pickupLocation,
                      'numberOfGuests': numberOfGuests,
                    },
                  );
                },
                icon: const Icon(Icons.car_rental),
                label: const Text('Đặt xe ngay'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.orange,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  textStyle: const TextStyle(fontSize: 16),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildIconText(IconData icon, String text) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 20, color: Colors.grey[700]),
        const SizedBox(width: 6),
        Text(text, style: const TextStyle(fontSize: 15)),
      ],
    );
  }

  Widget _buildInfoTile(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, color: Colors.blueGrey, size: 20),
          const SizedBox(width: 8),
          Text(
            '$label: ',
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 15),
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
