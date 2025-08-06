import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Service_model.dart';
import 'package:travel_app/Data/model/hotel_model.dart';
import 'package:travel_app/Data/model/room_model.dart';
import 'package:travel_app/representation/screen/cart_screen.dart';
import 'package:travel_app/representation/screen/hotel_payment_screen.dart';
import 'package:travel_app/services/FavoriteRoomService.dart';
import 'package:travel_app/services/HotelService.dart';

class RoomDetailScreen extends StatefulWidget {
  static const routeName = '/room_detail_screen';
  final Room room;
  final List<DateTime> bookedDates;
  final List<HotelModel> hotels;
  final DateTime startDate;
  final DateTime endDate;

  const RoomDetailScreen({
    Key? key,
    required this.room,
    required this.bookedDates,
    required this.hotels,
    required this.startDate,
    required this.endDate,
  }) : super(key: key);

  @override
  _RoomDetailScreenState createState() => _RoomDetailScreenState();
}

class _RoomDetailScreenState extends State<RoomDetailScreen> {
  List<HotelServiceModel> _services = [];
  List<HotelServiceModel> _selectedServices = [];
  bool _isLoadingServices = true;
  TextEditingController _noteController = TextEditingController();
  bool _showNote = false;
  bool _inCart = false;
  String? _userId;
  String? _token;

  @override
  void initState() {
    super.initState();
    _initUserData();
    _fetchServices();
  }

  Future<void> _initUserData() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    _userId = prefs.getString('userId');
    _token = prefs.getString('token');
    if (_userId != null) {
      await _checkCartStatus();
    }
  }

  Future<void> _checkCartStatus() async {
    try {
      final response = await FavoriteRoomService.getAllFavorites(_userId!);
      setState(() {
        _inCart = response.rooms.any((room) => room.id == widget.room.id);
      });
    } catch (e) {
      debugPrint('Error checking cart status: $e');
    }
  }

  Future<void> _fetchServices() async {
    try {
      final result = await getDichVuByPhong(widget.room.id);
      setState(() {
        _services = result;
        _isLoadingServices = false;
      });
    } catch (e) {
      debugPrint('Error fetching services: $e');
      setState(() => _isLoadingServices = false);
    }
  }

  Future<void> _toggleCart() async {
  if (_userId == null || _token == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Vui lòng đăng nhập để sử dụng tính năng này')),
    );
    Navigator.pushNamed(context, '/login_screen');
    return;
  }

  if (_inCart) return; // không làm gì nếu đã có trong giỏ

  try {
    final result = await FavoriteRoomService.addRoomToFavorite(
      userId: _userId!,
      roomId: widget.room.id,
      startDate: widget.startDate,
      endDate: widget.endDate,
      services: _selectedServices.map((e) => e.id).toList(),
      note: _noteController.text,
    );

    if (result) {
      setState(() => _inCart = true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã thêm vào giỏ hàng')),
      );
      // Chuyển đến CartScreen sau khi thêm thành công
      Navigator.pushNamed(
        context,
        CartScreen.routeName,
        arguments: {'token': _token}, // Truyền token nếu cần
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Thêm vào giỏ hàng thất bại')),
      );
    }
  } catch (e) {
    debugPrint('Error adding to cart: $e');
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Lỗi: ${e.toString()}')),
    );
  }
}
  @override
  Widget build(BuildContext context) {
    HotelModel selectedHotel = widget.hotels.firstWhere(
      (hotel) => hotel.id.trim() == widget.room.idks.trim(),
      orElse: () => HotelModel.empty(),
    );

    return Scaffold(
     appBar: AppBar(
  title: const Text('Chi tiết phòng'),
  backgroundColor: Colors.blue,
  actions: [
    IconButton(
      icon: const Icon(Icons.shopping_cart),
      tooltip: 'Xem giỏ hàng',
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
            const SnackBar(content: Text('Vui lòng đăng nhập để xem giỏ hàng')),
          );
          Navigator.pushNamed(context, '/login_screen');
        }
      },
    ),
  ],
),

      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.network(
                widget.room.hinhAnhPhong,
                width: double.infinity,
                height: 250,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) =>
                    const Icon(Icons.error),
              ),
            ),
            const SizedBox(height: 16),
            Text(widget.room.tenPhong,
                style:
                    const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text('Giá: ${widget.room.gia} VND / đêm',
                style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Colors.red)),
            const SizedBox(height: 8),
            Text('Loại phòng: ${widget.room.tenLp}',
                style: const TextStyle(fontSize: 16)),
            Text('Máy lạnh: ${widget.room.mayLanh ? "Có" : "Không"}',
                style: const TextStyle(fontSize: 16)),
            const SizedBox(height: 16),
            const Text('Ngày đặt phòng:',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text(
                'Từ: ${widget.startDate.day}/${widget.startDate.month}/${widget.startDate.year} đến: ${widget.endDate.day}/${widget.endDate.month}/${widget.endDate.year}',
                style: const TextStyle(fontSize: 16)),
            const SizedBox(height: 16),
            const Text('Chọn dịch vụ đi kèm:',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            _isLoadingServices
                ? const Center(child: CircularProgressIndicator())
                : _services.isEmpty
                    ? const Text('Không có dịch vụ nào cho phòng này.')
                    : Column(
                        children: _services
                            .map(
                              (dv) => CheckboxListTile(
                                title: Text(dv.tenDichVu),
                                value: _selectedServices.contains(dv),
                                onChanged: (value) => setState(() {
                                  value == true
                                      ? _selectedServices.add(dv)
                                      : _selectedServices.remove(dv);
                                }),
                                controlAffinity:
                                    ListTileControlAffinity.leading,
                              ),
                            )
                            .toList(),
                      ),
            const SizedBox(height: 24),
            GestureDetector(
              onTap: () => setState(() => _showNote = !_showNote),
              child: Row(
                children: [
                  Icon(_showNote ? Icons.expand_less : Icons.expand_more,
                      color: Colors.blue),
                  const SizedBox(width: 8),
                  const Text('Chú Thích (nếu có)',
                      style:
                          TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                ],
              ),
            ),
            if (_showNote)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 8.0),
                child: TextField(
                  controller: _noteController,
                  decoration: const InputDecoration(
                    border: OutlineInputBorder(),
                    labelText: 'Nhập yêu cầu hoặc chú thích của bạn',
                    hintText: 'Ví dụ: Cần phòng yên tĩnh...',
                  ),
                  maxLines: 3,
                ),
              ),
            const SizedBox(height: 16),
            Center(
              child: ElevatedButton.icon(
                onPressed: _inCart ? null : _toggleCart,
                icon: const Icon(Icons.add_shopping_cart),
                label: Text(
                    _inCart ? 'Đã có trong giỏ hàng' : 'Thêm vào giỏ hàng'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.orange,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 40, vertical: 14),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8)),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Center(
              child: ElevatedButton(
                onPressed: () {
                  if (selectedHotel.id.isEmpty) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                          content:
                              Text('Không tìm thấy khách sạn để đặt phòng')),
                    );
                    return;
                  }
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => HotelPaymentScreen(
                        room: widget.room,
                        hotel: selectedHotel,
                        startDate: widget.startDate,
                        endDate: widget.endDate,
                        selectedServices: _selectedServices,
                        chuthich: _noteController.text,
                      ),
                    ),
                  );
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 40, vertical: 14),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8)),
                ),
                child: const Text('Đặt phòng ngay',
                    style: TextStyle(fontSize: 18, color: Colors.white)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
