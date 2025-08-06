import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/Yatch_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/helpers/asset_helper.dart';
import 'package:travel_app/representation/screen/cruiseSelectio_screen.dart';
import 'package:travel_app/services/DuThuyenService.dart';
import 'package:intl/intl.dart';

class CruiseScreen extends StatefulWidget {
  const CruiseScreen({Key? key}) : super(key: key);

  static const String routeName = '/cruise_screen';

  @override
  State<CruiseScreen> createState() => _CruiseScreenState();
}

class _CruiseScreenState extends State<CruiseScreen> {
  List<String> diemDis = [];
  List<String> diemDens = [];
  List<DuThuyen> randomCruises = [];

  String? selectedDiemDi;
  String? selectedDiemDen;
  DateTime? selectedDate;
  bool isLoadingRandomCruises = false;

  @override
  void initState() {
    super.initState();
    _loadDiemDiVaDiemDen();
    _loadRandomCruises();
  }

  Future<void> _loadDiemDiVaDiemDen() async {
    try {
      final data = await DuThuyenService.fetchDiemDiVaDiemDen();
      print('Dữ liệu trả về: $data');
      setState(() {
        diemDis = data['diemDi'] ?? [];
        diemDens = data['diemDen'] ?? [];
      });
    } catch (e) {
      print('Lỗi lấy điểm đi/điểm đến: $e');
    }
  }

  Future<void> _loadRandomCruises() async {
    setState(() {
      isLoadingRandomCruises = true;
    });

    try {
      final allCruises = await DuThuyenService.fetchAllDuThuyen();

      // Lấy ngẫu nhiên 3 du thuyền từ danh sách
      allCruises.shuffle();
      final randomList = allCruises.take(3).toList();

      setState(() {
        randomCruises = randomList;
        isLoadingRandomCruises = false;
      });
    } catch (e) {
      print('Lỗi khi lấy du thuyền ngẫu nhiên: $e');
      setState(() {
        isLoadingRandomCruises = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Không thể tải du thuyền đề xuất: $e')),
      );
    }
  }

  Future<void> _pickDate() async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: selectedDate ?? DateTime.now(),
      firstDate: DateTime.now(),
      lastDate: DateTime(2100),
      locale: const Locale('vi'),
    );

    if (picked != null && picked != selectedDate) {
      setState(() {
        selectedDate = picked;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Du thuyền'),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            _buildSearchForm(),
            _buildBanner(),
            _buildCruiseList(),
            _buildDiscountTitle(),
          ],
        ),
      ),
    );
  }

  Widget _buildSearchForm() {
    return Container(
      padding: const EdgeInsets.all(16),
      margin: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 6,
            offset: Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        children: [
          _buildDropdown(
            icon: Icons.location_on,
            label: 'Chọn thành phố khởi hành',
            items: diemDis,
            selectedValue: selectedDiemDi,
            onChanged: (value) {
              setState(() {
                selectedDiemDi = value;
              });
            },
          ),
          const SizedBox(height: 12),
          _buildDropdown(
            icon: Icons.place,
            label: 'Chọn điểm đến',
            items: diemDens,
            selectedValue: selectedDiemDen,
            onChanged: (value) {
              setState(() {
                selectedDiemDen = value;
              });
            },
          ),
          const SizedBox(height: 12),
          GestureDetector(
            onTap: _pickDate,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                border: Border.all(color: Colors.grey.shade300),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  const Icon(Icons.calendar_month, color: Colors.blue),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      selectedDate == null
                          ? 'Chọn ngày khởi hành'
                          : '${selectedDate!.day}/${selectedDate!.month}/${selectedDate!.year}',
                      style: const TextStyle(fontSize: 14),
                    ),
                  ),
                  const Icon(Icons.arrow_drop_down),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.blue,
              minimumSize: const Size.fromHeight(48),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
            ),
            onPressed: () async {
  if (selectedDiemDi == null ||
      selectedDiemDen == null ||
      selectedDate == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Vui lòng chọn đầy đủ thông tin')),
    );
    return;
  }

  try {
    final formattedDate = DateFormat('yyyy-MM-dd').format(selectedDate!);

    final Map<String, dynamic> response =
        await DuThuyenService.fetchDuThuyenByFilter(
      diemDi: selectedDiemDi!,
      diemDen: selectedDiemDen!,
      thoiGianKhoiHanh: formattedDate,
    );

    final String resultType = response['resultType'] ?? 'none';
    final String? message = response['message'];
    final List<dynamic>? rawData = response['duThuyenList'];

    // Parse danh sách du thuyền
    final List<DuThuyen> duThuyenList = rawData != null
        ? rawData.map<DuThuyen>((item) => DuThuyen.fromJson(item)).toList()
        : [];

    // Phân loại: primary hay suggestion
    final List<DuThuyen> primaryCruises =
        resultType == 'primary' ? duThuyenList : [];
    final List<DuThuyen> suggestedCruises =
        resultType != 'primary' ? duThuyenList : [];

    if (duThuyenList.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(message ??
              'Không tìm thấy du thuyền phù hợp. Vui lòng thử lại.'),
        ),
      );
    } else if (resultType == 'suggestion_same_route' ||
        resultType == 'suggestion_other_routes') {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(message ?? 'Đây là các gợi ý thay thế.')),
      );
    }

    // Điều hướng đến màn hình kết quả
    Navigator.pushNamed(
      context,
      CruiseSelectionScreen.routeName,
      arguments: {
        'primaryCruises': primaryCruises,
        'suggestedCruises': suggestedCruises,
        'selectedDate': selectedDate,
      },
    );
  } catch (e) {
    print('Lỗi khi tìm du thuyền: $e');
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Đã xảy ra lỗi khi tải du thuyền: $e')),
    );
  }
},

            child: const Text('Khám phá du thuyền'),
          ),
        ],
      ),
    );
  }

  Widget _buildDropdown({
    required IconData icon,
    required String label,
    required List<String> items,
    required String? selectedValue,
    required Function(String?) onChanged,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey.shade300),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Icon(icon, color: Colors.blue),
          const SizedBox(width: 12),
          Expanded(
            child: DropdownButton<String>(
              isExpanded: true,
              value: selectedValue,
              hint: Text(label),
              underline: const SizedBox(),
              items: items.map((item) {
                return DropdownMenuItem(
                  value: item,
                  child: Text(item),
                );
              }).toList(),
              onChanged: onChanged,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBanner() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Chờ đón Hải trình Diệu kỳ',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 12),
          ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: Image.asset(
              AssetHelper.poster,
              height: 180,
              width: double.infinity,
              fit: BoxFit.cover,
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'Đặt vé Disney Adventure Cruise ngay',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }

  Widget _buildCruiseList() {
    if (isLoadingRandomCruises) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 20),
        child: Center(child: CircularProgressIndicator()),
      );
    }

    if (randomCruises.isEmpty) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 20),
        child: Text('Không có du thuyền đề xuất'),
      );
    }

    return SizedBox(
      height: 260,
      child: ListView.builder(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        itemCount: randomCruises.length,
        itemBuilder: (context, index) {
          final cruise = randomCruises[index];
          return _buildCruiseCard(cruise: cruise);
        },
      ),
    );
  }

  Widget _buildCruiseCard({required DuThuyen cruise}) {
    final baseUrl = '${Config.apiURLIMG}';
    final List<String> hinhAnhList = cruise.hinhAnh ?? [];
    final String mainImage = hinhAnhList.isNotEmpty
        ? '$baseUrl${hinhAnhList.first}'
        : 'https://via.placeholder.com/300';

    final priceFormat = NumberFormat.currency(locale: 'vi_VN', symbol: 'VND');
    final formattedPrice = priceFormat.format(cruise.gia);

    return GestureDetector(
      onTap: () {
        Navigator.pushNamed(
          context,
          CruiseSelectionScreen.routeName,
          arguments: {
            'cruises': [cruise], // Truyền du thuyền được chọn
            'selectedDate': selectedDate,
          },
        );
      },
      child: Container(
        width: 180,
        margin: const EdgeInsets.only(right: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          boxShadow: const [
            BoxShadow(
                color: Colors.black12, blurRadius: 4, offset: Offset(0, 2)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                ClipRRect(
                  borderRadius:
                      const BorderRadius.vertical(top: Radius.circular(16)),
                  child: Image.network(
                    mainImage, // Sử dụng hình ảnh từ API
                    height: 120,
                    width: 180,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) => Image.asset(
                      AssetHelper.duthuyen1, // Fallback image
                      height: 120,
                      width: 180,
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
                Positioned(
                  top: 8,
                  left: 8,
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.redAccent,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      cruise.diemDen ?? 'Du thuyền',
                      style: const TextStyle(color: Colors.white, fontSize: 12),
                    ),
                  ),
                ),
                const Positioned(
                  top: 8,
                  right: 8,
                  child: Icon(Icons.favorite_border, color: Colors.white),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(8.0),
              child: Text(
                cruise.tenDuThuyen ?? 'Tên du thuyền',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8.0),
              child: Text(
                'Từ $formattedPrice',
                style: const TextStyle(
                  color: Colors.deepOrange,
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDiscountTitle() {
    return const Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 32),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Text(
          'Mã giảm du thuyền',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
      ),
    );
  }
}
