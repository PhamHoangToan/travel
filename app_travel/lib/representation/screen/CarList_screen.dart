import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:travel_app/Data/model/Car.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/car_detail_screen.dart';

class CarListScreen extends StatefulWidget {
  final String location;
  final String pickupDate;
  final String dropoffDate;
  final bool hasDriver;

  const CarListScreen({
    Key? key,
    required this.location,
    required this.pickupDate,
    required this.dropoffDate,
    required this.hasDriver,
  }) : super(key: key);

  @override
  State<CarListScreen> createState() => _CarListScreenState();
}

class _CarListScreenState extends State<CarListScreen> {
  List<CarItem> exactCars = [];
  Map<String, List<CarItem>> suggestedGroups = {};
  bool isLoading = true;
  String? errorMessage;

  late DateTime? startDate;
  late DateTime? endDate;

  @override
  void initState() {
    super.initState();
    startDate = parseDate(widget.pickupDate);
    endDate = parseDate(widget.dropoffDate);
    fetchCars();
  }

  Future<void> fetchCars() async {
    try {
      final response = await http.get(Uri.parse(
        '${Config.apiURL}/car/available'
        '?location=${Uri.encodeQueryComponent(widget.location)}'
        '&pickup=${Uri.encodeQueryComponent(widget.pickupDate)}'
        '&dropoff=${Uri.encodeQueryComponent(widget.dropoffDate)}'
        '&hasDriver=${widget.hasDriver}',
      ));

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        if (data.containsKey('danhSachXe')) {
          exactCars = (data['danhSachXe'] as List)
              .map((car) => CarItem.fromJson(car))
              .toList();
        } else if (data.containsKey('goiYXe')) {
          errorMessage = data['thongBao'];

          final Map<String, dynamic> goiYXe = data['goiYXe'];
          suggestedGroups = {};

          if (goiYXe['cungDiaDiem'] != null) {
            suggestedGroups['Cùng địa điểm'] = (goiYXe['cungDiaDiem'] as List)
                .map((car) => CarItem.fromJson(car))
                .toList();
          }
          if (goiYXe['cungTaiXe'] != null) {
            suggestedGroups['Cùng tuỳ chọn tài xế'] =
                (goiYXe['cungTaiXe'] as List)
                    .map((car) => CarItem.fromJson(car))
                    .toList();
          }
          if (goiYXe['cungLoaiXe'] != null) {
            (goiYXe['cungLoaiXe'] as Map<String, dynamic>).forEach((loai, list) {
              suggestedGroups['Loại xe: $loai'] = (list as List)
                  .map((car) => CarItem.fromJson(car))
                  .toList();
            });
          }
          if (goiYXe['khacHoanToan'] != null) {
            suggestedGroups['Khác hoàn toàn'] = (goiYXe['khacHoanToan'] as List)
                .map((car) => CarItem.fromJson(car))
                .toList();
          }
        }

        setState(() {
          isLoading = false;
        });
      } else {
        throw Exception('Không tải được danh sách xe - Mã lỗi: ${response.statusCode}');
      }
    } catch (e) {
      setState(() {
        isLoading = false;
        errorMessage = 'Lỗi: $e';
      });
    }
  }

  DateTime? parseDate(String dateStr) {
    try {
      return DateTime.parse(dateStr);
    } catch (_) {
      return null;
    }
  }

  Widget buildCarCard(CarItem car) {
    return InkWell(
      onTap: () {
        if (startDate == null || endDate == null) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Ngày nhận hoặc trả xe không hợp lệ')),
          );
          return;
        }

        Navigator.pushNamed(
          context,
          CarDetailScreen.routeName,
          arguments: {
            'car': car,
            'startDate': startDate!,
            'endDate': endDate!,
            'pickupLocation': car.pickupLocation,
            'dropoffLocation': car.pickupLocation,
            'pickupDate': startDate!.toIso8601String(),
            'dropoffDate': endDate!.toIso8601String(),
            'numberOfGuests': 1,
          },
        );
      },
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              Image.network(
                car.imagePath.startsWith('http')
                    ? car.imagePath
                    : '${Config.apiURLIMG}${car.imagePath}',
                width: 100,
                height: 70,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) =>
                    const Icon(Icons.broken_image, size: 70, color: Colors.grey),
                loadingBuilder: (context, child, loadingProgress) {
                  if (loadingProgress == null) return child;
                  return const SizedBox(
                    width: 100,
                    height: 70,
                    child: Center(child: CircularProgressIndicator()),
                  );
                },
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(car.title,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        const Icon(Icons.event_seat, size: 16),
                        const SizedBox(width: 4),
                        Text('${car.seats}'),
                        const SizedBox(width: 12),
                        const Icon(Icons.work, size: 16),
                        const SizedBox(width: 4),
                        Text('${car.bags}'),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Từ ${car.price} VND/ngày',
                      style: const TextStyle(
                        color: Colors.deepOrange,
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget buildGroupedSuggestions() {
    return ListView(
      children: suggestedGroups.entries.map((entry) {
        final groupTitle = entry.key;
        final groupCars = entry.value;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 16, 12, 6),
              child: Text(
                groupTitle,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.lightBlue,
                ),
              ),
            ),
            ...groupCars.map(buildCarCard).toList(),
          ],
        );
      }).toList(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Xe ở ${widget.location}', style: const TextStyle(fontSize: 16)),
        leading: const BackButton(),
        backgroundColor: Colors.lightBlue,
      ),
      body: isLoading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  color: Colors.lightBlue.shade50,
                  child: Row(
                    children: [
                      const Icon(Icons.calendar_today, color: Colors.black54),
                      const SizedBox(width: 8),
                      Text('${widget.pickupDate} - ${widget.dropoffDate}'),
                    ],
                  ),
                ),
                if (errorMessage != null)
                  Padding(
                    padding: const EdgeInsets.all(12.0),
                    child: Text(
                      errorMessage!,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w500,
                        color: Colors.redAccent,
                      ),
                    ),
                  ),
                Expanded(
                  child: exactCars.isNotEmpty
                      ? ListView.builder(
                          itemCount: exactCars.length,
                          itemBuilder: (context, index) {
                            return buildCarCard(exactCars[index]);
                          },
                        )
                      : suggestedGroups.isNotEmpty
                          ? buildGroupedSuggestions()
                          : const Center(child: Text("Không có xe nào khả dụng.")),
                ),
              ],
            ),
    );
  }
}
