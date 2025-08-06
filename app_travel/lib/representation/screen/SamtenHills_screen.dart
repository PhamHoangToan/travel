import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import '../../config.dart';

class SamtenHillsScreen extends StatefulWidget {
  const SamtenHillsScreen({Key? key}) : super(key: key);
  static const String routeName = '/tour_screen';

  @override
  State<SamtenHillsScreen> createState() => _SamtenHillsScreenState();
}

class _SamtenHillsScreenState extends State<SamtenHillsScreen> {
   late TourModel tour;
  //late Map<String, dynamic> tour;
  List<Map<String, dynamic>> tourOptions = [];
  bool isLoading = true;
  int selectedDateIndex = 0;
  final _commentController = TextEditingController();
  int _selectedRating = 0;
  String? _idKhachHang;

  final List<String> dates = [
    '25 Thg 6',
    '26 Thg 6',
    '27 Thg 6',
    '28 Thg 6',
    '29 Thg 6',
    '30 Thg 6'
  ];

  @override
  void initState() {
    super.initState();
    _loadUser();
  }

  Future<void> _loadUser() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _idKhachHang = prefs.getString("userId") ?? "";
    });
  }

  Future<void> fetchTourOptions(String tourId) async {
    try {
      final url = Uri.parse('${Config.apiURL}/tour-options/$tourId');
      final response = await http.get(url);

      if (response.statusCode == 200) {
        setState(() {
          tourOptions =
              List<Map<String, dynamic>>.from(json.decode(response.body));
          isLoading = false;
        });
      } else {
        throw Exception('Failed to load tour options');
      }
    } catch (e) {
      print('Lỗi tải tour options: $e');
      setState(() => isLoading = false);
    }
  }

  Future<Map<String, dynamic>> layDanhGiaTheoTour(String idTour) async {
    final url = Uri.parse('${Config.apiURL}/danhgia/tour/$idTour');
    try {
      final response = await http.get(url);
      final data = jsonDecode(response.body);
      return {
        "statusCode": response.statusCode,
        "success": data["success"] ?? false,
        "data": data["data"] ?? [],
        "message": data["message"] ?? "",
      };
    } catch (e) {
      return {
        "statusCode": 500,
        "success": false,
        "data": [],
        "message": "Lỗi kết nối hoặc server: ${e.toString()}",
      };
    }
  }

  Future<Map<String, dynamic>> taoDanhGia({
    required int rating,
    String? binhLuan,
    required String idKhachHang,
    String? idKhachSan,
    String? idTour,
    String? idCabin,
    String? idCar,
  }) async {
    final url = Uri.parse('${Config.apiURL}/danhgia');
    try {
      final Map<String, dynamic> payload = {
        "rating": rating,
        "binhLuan": binhLuan ?? "",
        "idKhachHang": idKhachHang,
      };
      if (idKhachSan != null) payload["idKhachSan"] = idKhachSan;
      if (idTour != null) payload["idTour"] = idTour;
      if (idCabin != null) payload["idCabin"] = idCabin;
      if (idCar != null) payload["idCar"] = idCar;
      final response = await http.post(
        url,
        headers: {"Content-Type": "application/json"},
        body: jsonEncode(payload),
      );
      final data = jsonDecode(response.body);
      return {
        "statusCode": response.statusCode,
        "success": data["success"] ?? false,
        "data": data["data"],
        "message": data["message"] ?? "Không rõ phản hồi",
      };
    } catch (e) {
      return {
        "statusCode": 500,
        "success": false,
        "message": "Lỗi mạng hoặc server: ${e.toString()}",
      };
    }
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  @override
void didChangeDependencies() {
  super.didChangeDependencies();
  if (ModalRoute.of(context)?.settings.arguments != null &&
      ModalRoute.of(context)!.settings.arguments is TourModel) {
    tour = ModalRoute.of(context)!.settings.arguments as TourModel;
    fetchTourOptions(tour.id!);
  } else {
    Navigator.pop(context);
  }
}

  @override
  Widget build(BuildContext context) {
    // Handle case where tour data might not be loaded yet
    if (tour.id == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Lỗi')),
        body: const Center(child: Text('Dữ liệu tour không hợp lệ')),
      );
    }

    final String imageUrl =
    (tour.image != null && tour.image!.startsWith('http'))
        ? tour.image!
        : '${Config.apiURLIMG}${tour.image ?? ''}';


    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        title: Text(
          tour.tourName ?? 'Chi tiết tour',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        actions: const [
          Icon(Icons.share),
          SizedBox(width: 12),
          Icon(Icons.bookmark_border),
          SizedBox(width: 12),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.network(
                imageUrl,
                width: double.infinity,
                height: 220,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) {
                  return const Icon(Icons.broken_image, size: 100);
                },
                loadingBuilder: (context, child, loadingProgress) {
                  if (loadingProgress == null) return child;
                  return const SizedBox(
                    height: 220,
                    child: Center(child: CircularProgressIndicator()),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    NumberFormat.currency(locale: 'vi_VN', symbol: '₫')
                        .format(tour.priceTour ?? 0),
                    style: const TextStyle(
                      color: Colors.deepOrange,
                      fontWeight: FontWeight.bold,
                      fontSize: 20,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.schedule, size: 18),
                      const SizedBox(width: 4),
                      Text('${tour.duration ?? 0} ngày'),
                      const SizedBox(width: 12),
                      const Icon(Icons.calendar_today, size: 18),
                      const SizedBox(width: 4),
                      Text(tour.startDate?.toString().split('T')[0] ?? 'N/A'),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Mô tả',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                  const SizedBox(height: 4),
                  Text(
                   tour.description ?? 'Không có mô tả',
                    style: const TextStyle(color: Colors.black87),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Chọn ngày',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                  const SizedBox(height: 8),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: List.generate(
                        dates.length,
                        (index) => Padding(
                          padding: const EdgeInsets.only(right: 8.0),
                          child: ChoiceChip(
                            label: Text(dates[index]),
                            selected: selectedDateIndex == index,
                            onSelected: (_) =>
                                setState(() => selectedDateIndex = index),
                            selectedColor: Colors.blue.shade100,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Gói dịch vụ',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                  const SizedBox(height: 8),
                  isLoading
                      ? const Center(child: CircularProgressIndicator())
                      : tourOptions.isEmpty
                          ? const Center(child: Text('Không có gói dịch vụ'))
                          : ListView.separated(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              itemCount: tourOptions.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 12),
                              itemBuilder: (context, index) {
                                final option = tourOptions[index];
                                return Container(
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(12),
                                    border:
                                        Border.all(color: Colors.grey.shade300),
                                  ),
                                  child: ListTile(
                                    contentPadding: const EdgeInsets.symmetric(
                                        horizontal: 16, vertical: 8),
                                    title: Text(
                                      option['title'] ?? 'Gói không tên',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.bold),
                                    ),
                                    subtitle: Text(NumberFormat.currency(
                                            locale: 'vi_VN', symbol: '₫')
                                        .format(option['price'] ?? 0)),
                                    trailing: ElevatedButton(
                                      onPressed: () {
                                        Navigator.pushNamed(
                                          context,
                                          '/bookingTour',
                                          arguments: {
                                            'tour': tour,
                                            'selectedOption': option,
                                          },
                                        );
                                      },
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: Colors.deepOrange,
                                      ),
                                      child: const Text('Chọn'),
                                    ),
                                  ),
                                );
                              },
                            ),
                  const SizedBox(height: 30),
                  _buildReviewSection(context, tour.id),
                  const SizedBox(height: 30),
                  _buildReviewForm(context, tour.id),
                  const SizedBox(height: 30),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildReviewSection(BuildContext context, String tourId) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Đánh giá',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 10),
        FutureBuilder<Map<String, dynamic>>(
          future: layDanhGiaTheoTour(tourId),
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            } else if (snapshot.hasError || !snapshot.hasData) {
              return const Text('Không thể tải đánh giá.');
            }

            final response = snapshot.data!;
            if (!response['success'] || response['data'].isEmpty) {
              return const Text('Chưa có đánh giá nào.');
            }

            final reviews = response['data'] as List<dynamic>;
            return ListView.builder(
              physics: const NeverScrollableScrollPhysics(),
              shrinkWrap: true,
              itemCount: reviews.length,
              itemBuilder: (context, index) {
                final review = reviews[index];
                return Card(
                  margin: const EdgeInsets.symmetric(vertical: 8),
                  child: Padding(
                    padding: const EdgeInsets.all(12.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              'Người dùng: ${review['idKhachHang']?['name'] ?? 'Ẩn danh'}',
                              style: const TextStyle(fontWeight: FontWeight.bold),
                            ),
                            const Spacer(),
                            Row(
                              children: List.generate(
                                5,
                                (i) => Icon(
                                  i < (review['rating'] ?? 0)
                                      ? Icons.star
                                      : Icons.star_border,
                                  color: Colors.amber,
                                  size: 20,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          review['binhLuan'] ?? 'Không có bình luận',
                          style: const TextStyle(fontSize: 14),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          DateFormat('dd/MM/yyyy').format(
                            DateTime.parse(
                                review['createdAt'] ?? DateTime.now().toString()),
                          ),
                          style: const TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                );
              },
            );
          },
        ),
      ],
    );
  }

  Widget _buildReviewForm(BuildContext context, String tourId) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Gửi đánh giá của bạn',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.start,
          children: List.generate(
            5,
            (index) => IconButton(
              icon: Icon(
                index < _selectedRating ? Icons.star : Icons.star_border,
                color: Colors.amber,
              ),
              onPressed: () {
                setState(() {
                  _selectedRating = index + 1;
                });
              },
            ),
          ),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _commentController,
          decoration: const InputDecoration(
            border: OutlineInputBorder(),
            labelText: 'Bình luận của bạn',
            hintText: 'Nhập nhận xét về tour...',
          ),
          maxLines: 3,
        ),
        const SizedBox(height: 10),
        ElevatedButton(
          onPressed: () async {
            if (_selectedRating == 0) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Vui lòng chọn số sao đánh giá')),
              );
              return;
            }

            if (_idKhachHang == null || _idKhachHang!.isEmpty) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Vui lòng đăng nhập để đánh giá')),
              );
              return;
            }

            final response = await taoDanhGia(
              rating: _selectedRating,
              binhLuan: _commentController.text,
              idKhachHang: _idKhachHang!,
              idTour: tourId,
            );

            if (response['statusCode'] == 403) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                    content: Text(
                        response['message'] ?? 'Bạn chưa được phép đánh giá')),
              );
              return;
            }

            if (response['success']) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Đánh giá đã được gửi thành công')),
              );
              _commentController.clear();
              setState(() {
                _selectedRating = 0;
              });
              // Refresh reviews by rebuilding the widget
              setState(() {});
            } else {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                    content: Text(response['message'] ?? 'Lỗi gửi đánh giá')),
              );
            }
          },
          child: const Text('Gửi đánh giá'),
        ),
      ],
    );
  }
}