import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/Yatch_model.dart';
import 'package:travel_app/config.dart';
import 'package:intl/intl.dart';

class CruiseSelectionScreen extends StatelessWidget {
  static const String routeName = '/cruise_selection';

  const CruiseSelectionScreen({Key? key}) : super(key: key);
@override
Widget build(BuildContext context) {
  final dynamic args = ModalRoute.of(context)?.settings.arguments;

  if (args == null || args is! Map<String, dynamic>) {
    return Scaffold(
      appBar: AppBar(title: const Text('Lỗi')),
      body: const Center(child: Text('Dữ liệu không hợp lệ')),
    );
  }

  final List<DuThuyen> primaryCruises = args['primaryCruises'] as List<DuThuyen>;
  final List<DuThuyen> suggestedCruises = args['suggestedCruises'] as List<DuThuyen>? ?? [];
  final DateTime selectedDate = args['selectedDate'] as DateTime;
  final bool hasPrimary = primaryCruises.isNotEmpty;

  return Scaffold(
    appBar: AppBar(
      title: const Text("Lựa chọn Du thuyền"),
      leading: IconButton(
        icon: const Icon(Icons.arrow_back),
        onPressed: () => Navigator.of(context).pop(),
      ),
    ),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16.0),
          child: Text(
            'Ngày khởi hành: ${DateFormat('dd/MM/yyyy').format(selectedDate)}',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
          ),
        ),

        if (!hasPrimary)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0),
            child: Text(
              'Không tìm thấy du thuyền phù hợp với lịch trình. Dưới đây là một số gợi ý:',
              style: const TextStyle(fontSize: 14, color: Colors.redAccent),
              textAlign: TextAlign.center,
            ),
          ),

        Expanded(
          child: ListView.builder(
            itemCount: hasPrimary ? primaryCruises.length : suggestedCruises.length,
            itemBuilder: (context, index) {
              final cruise = hasPrimary ? primaryCruises[index] : suggestedCruises[index];
              final baseUrl = Config.apiURLIMG;
              final imageUrl = (cruise.hinhAnh?.isNotEmpty == true)
                  ? '$baseUrl${cruise.hinhAnh!.first}'
                  : 'https://via.placeholder.com/180';

              return Padding(
                padding: const EdgeInsets.all(12.0),
                child: GestureDetector(
                  onTap: () {
                    Navigator.pushNamed(
                      context,
                      '/cruise_detail',
                      arguments: {
                        'cruise': cruise,
                        'selectedDate': selectedDate,
                      },
                    );
                  },
                  child: Card(
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    elevation: 4,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        ClipRRect(
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
                          child: Image.network(
                            imageUrl,
                            height: 180,
                            width: double.infinity,
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) => Container(
                              height: 180,
                              color: Colors.grey[200],
                              child: const Icon(Icons.image_not_supported),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(12.0),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                cruise.tenDuThuyen ?? 'Tên không xác định',
                                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Icon(Icons.sync, size: 16, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Text("Khứ hồi từ ${cruise.diemDi}",
                                      style: const TextStyle(color: Colors.grey)),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.calendar_today, size: 16, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Text(
                                    "Khởi hành: ${DateFormat('dd/MM/yyyy').format(cruise.thoiGianKhoiHanh)}",
                                    style: const TextStyle(color: Colors.grey),
                                  ),
                                  const Spacer(),
                                  if (!hasPrimary)
                                    const Text("Gợi ý", style: TextStyle(color: Colors.blue)),
                                ],
                              ),
                              const SizedBox(height: 8),
                              const Text("Chỉ từ", style: TextStyle(color: Colors.grey)),
                              Text(
                                "${NumberFormat.currency(locale: 'vi', symbol: 'VND').format(cruise.gia ?? 0)}",
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.deepOrange,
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
            },
          ),
        ),
      ],
    ),
  );
}

}
