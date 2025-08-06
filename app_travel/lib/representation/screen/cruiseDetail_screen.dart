import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/Yatch_model.dart';
import 'package:travel_app/Data/model/cabin.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/CabinDetail_Screen.dart';
import 'package:travel_app/services/DuThuyenService.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

class CruiseDetailScreen extends StatefulWidget {
  static const String routeName = '/cruise_detail';

  const CruiseDetailScreen({Key? key}) : super(key: key);

  @override
  _CruiseDetailScreenState createState() => _CruiseDetailScreenState();
}

class _CruiseDetailScreenState extends State<CruiseDetailScreen> {
  final _ratingController = TextEditingController();
  final _commentController = TextEditingController();
  int _selectedRating = 0;
  String? _idKhachHang;
  late DuThuyen cruise;
  late DateTime selectedDate;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final args = ModalRoute.of(context)?.settings.arguments;
    if (args != null && args is Map<String, dynamic>) {
      cruise = args['cruise'];
      selectedDate = args['selectedDate'];
    }
  }

  Future<Map<String, dynamic>> layDanhGiaTheoDuThuyen(String idDuThuyen) async {
    final url = Uri.parse('${Config.apiURL}/danhgia/duthuyen/$idDuThuyen');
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

  Future<void> _loadUser() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _idKhachHang = prefs.getString("userId") ?? "";
    });
  }

  @override
  void initState() {
    super.initState();
    _loadUser();
  }

  Future<Map<String, dynamic>> taoDanhGia({
    required int rating,
    String? binhLuan,
    required String idKhachHang,
    String? idDuThuyen,
    String? idKhachSan,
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
      if (idDuThuyen != null) payload["idDuThuyen"] = idDuThuyen;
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
    _ratingController.dispose();
    _commentController.dispose();

    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dynamic args = ModalRoute.of(context)?.settings.arguments;

    if (args == null || args is! Map<String, dynamic>) {
      return Scaffold(
        appBar: AppBar(title: const Text('Lỗi')),
        body: const Center(child: Text('Dữ liệu không hợp lệ')),
      );
    }

    final DuThuyen duThuyen = args['cruise'] as DuThuyen;
    final DateTime selectedDate = args['selectedDate'] as DateTime;

    if (duThuyen.id == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Lỗi')),
        body: const Center(child: Text('Thiếu ID du thuyền')),
      );
    }

    print('yachtId: ${duThuyen.id}');
    print('selectedDate: ${DateFormat('yyyy-MM-dd').format(selectedDate)}');

    final baseUrl = '${Config.apiURLIMG}';
    final List<String> hinhAnhList = duThuyen.hinhAnh ?? [];
    final String mainImage = hinhAnhList.isNotEmpty
        ? '$baseUrl${hinhAnhList.first}'
        : 'https://via.placeholder.com/300';

    return Scaffold(
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildHeader(context, mainImage, hinhAnhList, baseUrl),
            const SizedBox(height: 16),
            _buildTitle(context, duThuyen),
            const SizedBox(height: 10),
            _buildInfoRow(
                FontAwesomeIcons.anchor, 'Khởi hành từ: ${duThuyen.diemDi}'),
            _buildInfoRow(Icons.flag, 'Điểm đến: ${duThuyen.diemDen}'),
            _buildInfoRow(Icons.bed, 'Số cabin: ${duThuyen.soCabin ?? 0}'),
            _buildInfoRow(
              Icons.date_range,
              'Khởi hành: ${DateFormat('EEEE, dd MMM yyyy', 'vi').format(selectedDate)}',
            ),
            _buildInfoRow(Icons.directions_boat,
                'Mô tả: ${duThuyen.moTa?.isNotEmpty == true ? duThuyen.moTa : 'Không rõ'}'),
            const Divider(height: 32),
            _buildPromo(),
            const SizedBox(height: 20),
            _buildPriceSection(context, duThuyen),
            const SizedBox(height: 30),
            _buildReviewSection(context, duThuyen.id!),
            const SizedBox(height: 30),
            _buildReviewForm(context, duThuyen.id!),
            const SizedBox(height: 30),
            FutureBuilder<String?>(
              future: DuThuyenService.getScheduleId(
                yachtId: duThuyen.id!,
                selectedDate: selectedDate,
              ),
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(child: CircularProgressIndicator());
                } else if (snapshot.hasError) {
                  return const Center(
                      child: Text(
                          'Không thể tải lịch trình. Vui lòng thử lại sau.'));
                } else if (!snapshot.hasData || snapshot.data == null) {
                  return const Center(
                      child: Text('Không có lịch trình cho ngày đã chọn.'));
                }

                final scheduleId = snapshot.data!;
                return FutureBuilder<List<Cabin>>(
                  future: DuThuyenService.getAvailableCabins(
                    yachtId: duThuyen.id!,
                    scheduleId: scheduleId,
                  ),
                  builder: (context, cabinSnapshot) {
                    if (cabinSnapshot.connectionState ==
                        ConnectionState.waiting) {
                      return const Center(child: CircularProgressIndicator());
                    } else if (cabinSnapshot.hasError) {
                      return Center(child: Text('Lỗi: ${cabinSnapshot.error}'));
                    } else if (!cabinSnapshot.hasData ||
                        cabinSnapshot.data!.isEmpty) {
                      return const Center(
                          child: Text('Không có cabin khả dụng.'));
                    }

                    final cabins = cabinSnapshot.data!;
                    return ListView.builder(
                      physics: const NeverScrollableScrollPhysics(),
                      shrinkWrap: true,
                      itemCount: cabins.length,
                      itemBuilder: (context, index) {
                        final cabin = cabins[index];
                        final List<String> hinhAnhCabinList =
                            cabin.images ?? [];
                        final String mainCabinImage = hinhAnhCabinList
                                .isNotEmpty
                            ? '${Config.baseImageURL}/${hinhAnhCabinList.first}'
                            : 'https://via.placeholder.com/300';

                        print(
                            'Ảnh chính của cabinId=${cabin.id}: $mainCabinImage');
                        print(
                            'Navigating to CabinDetailScreen: cabinId=${cabin.id}, scheduleId=$scheduleId');

                        return Padding(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 16, vertical: 8),
                          child: Card(
                            elevation: 2,
                            child: ListTile(
                              leading: ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: Image.network(
                                  mainCabinImage,
                                  width: 60,
                                  height: 60,
                                  fit: BoxFit.cover,
                                  errorBuilder: (context, error, stackTrace) {
                                    return const Icon(Icons.broken_image);
                                  },
                                  loadingBuilder:
                                      (context, child, loadingProgress) {
                                    if (loadingProgress == null) return child;
                                    return const SizedBox(
                                      width: 60,
                                      height: 60,
                                      child: Center(
                                          child: CircularProgressIndicator(
                                              strokeWidth: 2)),
                                    );
                                  },
                                ),
                              ),
                              title: Text(cabin.name ?? 'Tên cabin'),
                              subtitle: Text(
                                  'Sức chứa: ${cabin.capacity ?? 0}\n${cabin.description ?? 'Không có mô tả'}'),
                              trailing: Text(
                                '${NumberFormat.currency(locale: 'vi', symbol: '₫').format(cabin.price ?? 0)}',
                                style: const TextStyle(
                                    color: Colors.red,
                                    fontWeight: FontWeight.bold),
                              ),
                              onTap: () {
                                if (scheduleId == null) {
                                  print('Error: scheduleId is null');
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                        content:
                                            Text('Lịch trình không khả dụng')),
                                  );
                                  return;
                                }
                                Navigator.pushNamed(
                                  context,
                                  CabinDetailScreen.routeName,
                                  arguments: {
                                    'cabin': cabin,
                                    'scheduleId': scheduleId,
                                  },
                                );
                              },
                            ),
                          ),
                        );
                      },
                    );
                  },
                );
              },
            ),
            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context, String mainImage,
      List<String> hinhAnhList, String baseUrl) {
    return Stack(
      children: [
        Image.network(
          mainImage,
          width: double.infinity,
          height: 280,
          fit: BoxFit.cover,
        ),
        Positioned(
          top: 40,
          left: 16,
          child: GestureDetector(
            onTap: () => Navigator.pop(context),
            child: const CircleAvatar(
              backgroundColor: Colors.black54,
              child: Icon(Icons.arrow_back, color: Colors.white),
            ),
          ),
        ),
        if (hinhAnhList.length > 1)
          Positioned(
            bottom: 16,
            left: 16,
            right: 16,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: hinhAnhList
                    .skip(1)
                    .take(4)
                    .map(
                      (img) => Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Image.network(
                            '$baseUrl$img',
                            width: 70,
                            height: 70,
                            fit: BoxFit.cover,
                          ),
                        ),
                      ),
                    )
                    .toList(),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildTitle(BuildContext context, DuThuyen duThuyen) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0),
      child: Text(
        duThuyen.tenDuThuyen ?? 'Chuyến du thuyền không tên',
        style: Theme.of(context)
            .textTheme
            .titleLarge
            ?.copyWith(fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 6),
      child: Row(
        children: [
          Icon(icon, size: 20, color: Colors.blueGrey),
          const SizedBox(width: 10),
          Expanded(child: Text(text, style: const TextStyle(fontSize: 14))),
        ],
      ),
    );
  }

  Widget _buildPromo() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.red.shade50,
          borderRadius: BorderRadius.circular(8),
        ),
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.red.shade200,
                borderRadius: BorderRadius.circular(6),
              ),
              child:
                  const Text('Ưu đãi', style: TextStyle(color: Colors.white)),
            ),
            const SizedBox(width: 10),
            const Expanded(
              child: Text(
                'Nhận đến 2 triệu điểm thưởng khi đặt tối thiểu từ 35 triệu',
                style: TextStyle(fontSize: 14),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPriceSection(BuildContext context, DuThuyen duThuyen) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text('Chỉ từ', style: TextStyle(fontSize: 16)),
              const SizedBox(width: 10),
              Text(
                '${NumberFormat.currency(locale: 'vi', symbol: '₫').format(duThuyen.gia ?? 0)} / khách',
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Colors.red,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          const Text('Bao gồm phí cảng và thuế',
              style: TextStyle(fontSize: 12, color: Colors.grey)),
        ],
      ),
    );
  }

  Widget _buildReviewSection(BuildContext context, String yachtId) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0),
      child: Column(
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
            future: layDanhGiaTheoDuThuyen(yachtId),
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
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold),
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
                              DateTime.parse(review['createdAt'] ??
                                  DateTime.now().toString()),
                            ),
                            style: const TextStyle(
                                fontSize: 12, color: Colors.grey),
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
      ),
    );
  }

  Widget _buildReviewForm(BuildContext context, String yachtId) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0),
      child: Column(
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
              hintText: 'Nhập nhận xét về du thuyền...',
            ),
            maxLines: 3,
          ),
          const SizedBox(height: 10),
          ElevatedButton(
            onPressed: () async {
              if (_selectedRating == 0) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                      content: Text('Vui lòng chọn số sao đánh giá')),
                );
                return;
              }

              if (_idKhachHang == null || _idKhachHang!.isEmpty) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Không tìm thấy người dùng')),
                );
                return;
              }

              final response = await taoDanhGia(
                rating: _selectedRating,
                binhLuan: _commentController.text,
                idKhachHang: _idKhachHang!,
                idDuThuyen: yachtId,
              );

              if (response['statusCode'] == 403) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                      content: Text(response['message'] ??
                          'Bạn chưa được phép đánh giá')),
                );
                return;
              }

              if (response['success']) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                      content: Text('Đánh giá đã được gửi thành công')),
                );
                _commentController.clear();
                setState(() {
                  _selectedRating = 0;
                });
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
      ),
    );
  }
}
