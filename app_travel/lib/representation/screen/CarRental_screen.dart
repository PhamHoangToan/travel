import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:travel_app/representation/screen/CarList_screen.dart';
import 'package:travel_app/services/car_service.dart';

class CarRentalScreen extends StatefulWidget {
  const CarRentalScreen({Key? key}) : super(key: key);

  static const String routeName = '/car_rental_screen';

  @override
  State<CarRentalScreen> createState() => _CarRentalScreenState();
}

class _CarRentalScreenState extends State<CarRentalScreen> {
  bool hasDriver = true;
  DateTime? startDate;
  int rentalDays = 1;
  TimeOfDay? pickupTime;
  DateTime? endDate;
  String? selectedLocation;
  List<String> pickupLocations = [];
  final dateFormat = DateFormat('EEE, dd MMM yyyy', 'vi');

  @override
void initState() {
  super.initState();
  // Danh sách địa điểm ngẫu nhiên hoặc cố định
  pickupLocations = _generateRandomLocations();
  selectedLocation = pickupLocations.isNotEmpty ? pickupLocations[0] : null;
}
List<String> _generateRandomLocations() {
  List<String> allLocations = [
    'Hà Nội',
    'TP. Hồ Chí Minh',
    'Đà Nẵng',
    'Nha Trang',
    'Đà Lạt',
    'Cần Thơ',
    'Huế',
    'Phú Quốc',
    'Vũng Tàu',
    'Quy Nhơn',
  ];

  allLocations.shuffle(); // Trộn ngẫu nhiên
  return allLocations.take(5).toList(); // Chọn 5 địa điểm bất kỳ
}


  Future<void> fetchLocations() async {
    try {
      final locations = await CarService.fetchPickupLocations();
      setState(() {
        pickupLocations = locations;
        selectedLocation = pickupLocations.isNotEmpty ? pickupLocations[0] : null;
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Lỗi khi tải địa điểm: $e")),
      );
    }
  }

  Future<void> _selectStartDate() async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: startDate ?? DateTime.now(),
      firstDate: DateTime.now(),
      lastDate: DateTime(2030),
    );
    if (picked != null) {
      setState(() {
        startDate = picked;
        _updateEndDate();
      });
    }
  }

 void _updateEndDate() {
  if (startDate != null) {
    // Giữ nguyên giờ bắt đầu, nhưng cộng (rentalDays - 1) ngày
    endDate = startDate!.add(Duration(days: rentalDays - 1));
  }
}




  Future<void> _selectPickupTime() async {
    final TimeOfDay? picked =
        await showTimePicker(context: context, initialTime: TimeOfDay(hour: 9, minute: 0));
    if (picked != null) {
      setState(() {
        pickupTime = picked;
      });
    }
  }
Future<void> _searchCars() async {
  if (startDate == null || pickupTime == null || selectedLocation == null || endDate == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Vui lòng chọn ngày, giờ và địa điểm")),
    );
    return;
  }

  try {
    // Gộp ngày + giờ thành DateTime
    final pickupDateTime = DateTime(
      startDate!.year,
      startDate!.month,
      startDate!.day,
      pickupTime!.hour,
      pickupTime!.minute,
    );

    // Giả định giờ trả xe là cùng giờ với giờ nhận
    final dropoffDateTime = DateTime(
      endDate!.year,
      endDate!.month,
      endDate!.day,
      pickupTime!.hour,
      pickupTime!.minute,
    );

    final result = await CarService.searchCars(
      pickupLocation: selectedLocation!,
      startDate: pickupDateTime,
      endDate: dropoffDateTime,
      hasDriver: hasDriver,
    );

    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => CarListScreen(
          location: selectedLocation!,
          pickupDate: pickupDateTime.toIso8601String(),
          dropoffDate: dropoffDateTime.toIso8601String(),
          hasDriver: hasDriver, 
        ),
      ),
    );
  } catch (e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text("Không thể tìm xe: $e")),
    );
  }
}

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Tìm thuê xe", style: TextStyle(color: Colors.white)),
        backgroundColor: Colors.blue,
        leading: const BackButton(color: Colors.white),
      ),
      body: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            children: [
              // Tabs
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => setState(() => hasDriver = true),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: hasDriver ? Colors.blue : Colors.white,
                        foregroundColor: hasDriver ? Colors.white : Colors.black,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                          side: const BorderSide(color: Colors.blue),
                        ),
                      ),
                      child: const Text("Có tài xế"),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => setState(() => hasDriver = false),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: !hasDriver ? Colors.blue : Colors.white,
                        foregroundColor: !hasDriver ? Colors.white : Colors.black,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                          side: const BorderSide(color: Colors.blue),
                        ),
                      ),
                      child: const Text("Tự lái"),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Địa điểm đón
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  const Icon(Icons.location_on, color: Colors.blue),
                  const SizedBox(width: 10),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: selectedLocation,
                      items: pickupLocations
                          .map((location) => DropdownMenuItem(
                                value: location,
                                child: Text(location),
                              ))
                          .toList(),
                      onChanged: (value) => setState(() => selectedLocation = value),
                      decoration: const InputDecoration(labelText: 'Địa điểm đón'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Ngày bắt đầu & số ngày
              Row(
                children: [
                  const Icon(Icons.calendar_today, color: Colors.blue),
                  const SizedBox(width: 10),
                  Expanded(
                    child: InkWell(
                      onTap: _selectStartDate,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: Text(
                          startDate != null
                              ? 'Th ${startDate!.weekday}, ${startDate!.day} thg ${startDate!.month} ${startDate!.year}'
                              : 'Chọn ngày bắt đầu',
                          style: const TextStyle(fontSize: 16),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(
                    width: 90,
                    child: TextFormField(
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: "Số ngày"),
                      initialValue: rentalDays.toString(),
                      onChanged: (value) {
                        setState(() {
                          rentalDays = int.tryParse(value) ?? 1;
                          _updateEndDate();
                        });
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Giờ đón
              Row(
                children: [
                  const Icon(Icons.access_time, color: Colors.blue),
                  const SizedBox(width: 10),
                  InkWell(
                    onTap: _selectPickupTime,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Text(
                        pickupTime != null
                            ? pickupTime!.format(context)
                            : 'Chọn giờ đón',
                        style: const TextStyle(fontSize: 16),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Ngày kết thúc
              if (endDate != null)
                Row(
                  children: [
                    const SizedBox(width: 36),
                    Text(
                      'Ngày kết thúc: Th ${endDate!.weekday}, ${endDate!.day} thg ${endDate!.month} ${endDate!.year}',
                      style: const TextStyle(fontSize: 16),
                    ),
                  ],
                ),
              const SizedBox(height: 30),

              // Button tìm xe
              SizedBox(
                width: double.infinity,
                height: 50,
                child: ElevatedButton(
                  onPressed: _searchCars,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.orange,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  child: const Text(
                    "Tìm xe",
                    style: TextStyle(fontSize: 18),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
