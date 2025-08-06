import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';
import 'package:travel_app/representation/screen/bookingCabin_screen.dart';
import 'package:travel_app/services/FavoriteRoomService.dart';

class CabinDetailScreen extends StatefulWidget {
  static const String routeName = '/cabin_detail_screen';

  final Cabin cabin;
  final String scheduleId;

  const CabinDetailScreen({
    Key? key,
    required this.cabin,
    required this.scheduleId,
  }) : super(key: key);

  @override
  State<CabinDetailScreen> createState() => _CabinDetailScreenState();
}

class _CabinDetailScreenState extends State<CabinDetailScreen> {
  bool isFavorite = false;
  String? userId;
  String? token;

  @override
  void initState() {
    super.initState();
    _initUserData();
  }

  Future<void> _initUserData() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      userId = prefs.getString('userId');
      token = prefs.getString('token');
    });
    if (userId != null) {
      await _checkFavoriteStatus();
    }
  }

  Future<void> _checkFavoriteStatus() async {
    try {
      final response = await FavoriteRoomService.getAllFavorites(userId!);
      setState(() {
        isFavorite = response.cabins.any((c) => c.id == widget.cabin.id);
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
        result = await FavoriteRoomService.removeCabinFromFavorite(
            userId!, widget.cabin.id!);
      } else {
        result = await FavoriteRoomService.addCabinToFavorite(
            userId!, widget.cabin.id!);
      }

      if (result) {
        setState(() {
          isFavorite = !isFavorite;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
                isFavorite ? 'Đã thêm vào giỏ hàng' : 'Đã xóa khỏi giỏ hàng'),
          ),
        );
        Navigator.pushNamed(
          context,
          CartScreen.routeName,
          arguments: token,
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

  @override
  Widget build(BuildContext context) {
    final List<String> images = widget.cabin.images ?? [];
    late String mainImage = images.isNotEmpty
        ? (images.first.startsWith('http')
            ? images.first
            : '${Config.baseImageURL}/${images.first}')
        : 'https://via.placeholder.com/300';

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.cabin.name ?? 'Chi tiết cabin'),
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
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Column(
  children: [
    Image.network(
      mainImage,
      width: double.infinity,
      height: 250,
      fit: BoxFit.cover,
      errorBuilder: (context, error, stackTrace) => Image.network(
        'https://via.placeholder.com/300',
        width: double.infinity,
        height: 250,
        fit: BoxFit.cover,
      ),
    ),
    if (images.length > 1)
      SizedBox(
        height: 100,
        child: ListView.builder(
          scrollDirection: Axis.horizontal,
          itemCount: images.length - 1,
          itemBuilder: (context, index) {
            final imageUrl = images[index + 1].startsWith('http')
                ? images[index + 1]
                : '${Config.baseImageURL}/${images[index + 1]}';
 print('Thumbnail URL: $imageUrl');
            return Padding(
              padding: const EdgeInsets.all(8.0),
              child: GestureDetector(
                onTap: () {
                  setState(() {
                    mainImage = imageUrl;
                  });
                },
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: Image.network(
                    imageUrl,
                    width: 80,
                    height: 80,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) =>
                        Image.network('https://via.placeholder.com/80'),
                  ),
                ),
              ),
            );
          },
        ),
      ),
  ],
),

            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.cabin.name ?? 'Tên cabin',
                    style: Theme.of(context)
                        .textTheme
                        .titleLarge
                        ?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Giá: ${NumberFormat.currency(locale: 'vi', symbol: '₫').format(widget.cabin.price ?? 0)}',
                    style: const TextStyle(
                        fontSize: 18,
                        color: Colors.red,
                        fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Text('Sức chứa: ${widget.cabin.capacity ?? 0} người'),
                  const SizedBox(height: 8),
                  Text('Diện tích: ${widget.cabin.area ?? 'Không rõ'} m²'),
                  const SizedBox(height: 8),
                  Text('Tầng: ${widget.cabin.floor ?? 'Không rõ'}'),
                  const SizedBox(height: 8),
                  Text(
                      'Mô tả: ${widget.cabin.description ?? 'Không có mô tả'}'),
                  const SizedBox(height: 8),
                  Text('Trạng thái: ${widget.cabin.status ?? 'Không rõ'}'),
                  const SizedBox(height: 8),
                  Text(
                      'Cho phép hút thuốc: ${widget.cabin.isSmokingAllowed == true ? 'Có' : 'Không'}'),
                  const SizedBox(height: 8),
                  Text(
                      'Thân thiện với thú cưng: ${widget.cabin.isPetFriendly == true ? 'Có' : 'Không'}'),
                  const SizedBox(height: 8),
                  Text(
                      'Đánh giá: ${widget.cabin.rating ?? 0}/5 (${widget.cabin.numReviews ?? 0} lượt đánh giá)'),
                  const SizedBox(height: 16),
                  const Text(
                    'Tiện nghi:',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: (widget.cabin.amenities ?? [])
                        .map((amenity) => Chip(
                              label: Text(amenity),
                              backgroundColor: Colors.blue.shade100,
                            ))
                        .toList(),
                  ),
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: isFavorite ? null : toggleFavorite,
                      icon: const Icon(Icons.add_shopping_cart),
                      label: Text(isFavorite
                          ? 'Đã thêm vào giỏ hàng'
                          : 'Thêm vào giỏ hàng'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 32, vertical: 12),
                        textStyle: const TextStyle(
                            fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () {
                        if (widget.scheduleId.isEmpty) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                                content: Text('Lịch trình không khả dụng')),
                          );
                          return;
                        }
                        Navigator.pushNamed(
                          context,
                          BookingCabinScreen.routeName,
                          arguments: {
                            'cabin': widget.cabin,
                            'yachtId': widget.cabin.yachtId,
                            'scheduleId': widget.scheduleId,
                          },
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.red,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 32, vertical: 12),
                        textStyle: const TextStyle(
                            fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                      child: const Text('Đặt ngay'),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }
}
