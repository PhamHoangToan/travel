import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/passenger_model.dart';
import 'package:travel_app/config.dart';
import 'package:intl/intl.dart';
import 'package:image_picker/image_picker.dart';
import 'package:qr_code_tools/qr_code_tools.dart';
import 'dart:io';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({Key? key}) : super(key: key);

  static const String routeName = '/profile_screen';

  @override
  _ProfileScreenState createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  List<KhachHangModel> passengers = [];
  bool isLoadingPassengers = false;
  String? errorMessage;
  File? _selectedImage;

  // TextEditingControllers for display-only fields
  late TextEditingController _nameController;
  late TextEditingController _emailController;
  late TextEditingController _cccdController;
  late TextEditingController _sdtController;
  late TextEditingController _ngaySinhController;
  DateTime? _selectedNgaySinh;

  @override
  void initState() {
    super.initState();
    // Initialize controllers
    _nameController = TextEditingController();
    _emailController = TextEditingController();
    _cccdController = TextEditingController();
    _sdtController = TextEditingController();
    _ngaySinhController = TextEditingController();
    fetchUserProfile();
  }

  @override
  void dispose() {
    // Dispose controllers to prevent memory leaks
    _nameController.dispose();
    _emailController.dispose();
    _cccdController.dispose();
    _sdtController.dispose();
    _ngaySinhController.dispose();
    super.dispose();
  }

  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  Future<void> fetchUserProfile() async {
    setState(() {
      isLoadingPassengers = true;
      errorMessage = null;
    });

    try {
      final token = await _getToken();
      final prefs = await SharedPreferences.getInstance();
      final userId = prefs.getString('userId');
      debugPrint('Retrieved token: $token');
      debugPrint('Retrieved userId: $userId');

      if (token == null) {
        debugPrint('No token found. User might not be logged in.');
        Navigator.pushNamed(context, '/login_screen');
        return;
      }

      final url = Uri.parse('${Config.apiURL}/user/profile');
      final response = await http.get(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      debugPrint('getUserProfile response: ${response.statusCode} - ${response.body}');

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        debugPrint('getUserProfile JSON: $data');
        final passenger = KhachHangModel.fromJson(data);
        debugPrint('Parsed passenger.id: ${passenger.id}');

        if (passenger.id.isEmpty) {
          throw Exception('Missing user ID in JSON');
        }

        setState(() {
          passengers = [passenger];
          _nameController.text = passenger.name?.isNotEmpty == true ? passenger.name! : 'Chưa cung cấp';
          _emailController.text = passenger.email?.isNotEmpty == true ? passenger.email! : 'Chưa cung cấp';
          _cccdController.text = passenger.cccd?.isNotEmpty == true ? passenger.cccd! : 'Chưa cung cấp';
          _sdtController.text = passenger.sdt?.isNotEmpty == true ? passenger.sdt! : 'Chưa cung cấp';
          _selectedNgaySinh = passenger.ngaySinh;
          _ngaySinhController.text = passenger.ngaySinh != null
              ? DateFormat('dd/MM/yyyy').format(passenger.ngaySinh!)
              : 'Chưa cung cấp';
        });
      } else {
        debugPrint('Failed to load current passenger: ${response.statusCode} - ${response.body}');
        setState(() {
          errorMessage = 'Không thể tải thông tin khách hàng: ${response.statusCode}';
          isLoadingPassengers = false;
        });
      }
    } catch (e) {
      debugPrint('Error loading current passenger: $e');
      setState(() {
        errorMessage = 'Lỗi: ${e.toString()}';
        isLoadingPassengers = false;
      });
    } finally {
      setState(() {
        isLoadingPassengers = false;
      });
    }
  }

  Future<void> updateUserProfile() async {
    setState(() {
      isLoadingPassengers = true;
      errorMessage = null;
    });

    try {
      final token = await _getToken();
      if (token == null) {
        debugPrint('No token found. User might not be logged in.');
        Navigator.pushNamed(context, '/login_screen');
        return;
      }

      final updatedData = {
        'name': _nameController.text != 'Chưa cung cấp' ? _nameController.text : null,
        'email': _emailController.text != 'Chưa cung cấp' ? _emailController.text : null,
        'cccd': _cccdController.text != 'Chưa cung cấp' ? _cccdController.text : null,
        'sdt': _sdtController.text != 'Chưa cung cấp' ? _sdtController.text : null,
        'ngaySinh': _selectedNgaySinh?.toIso8601String(),
      };

      final url = Uri.parse('${Config.apiURL}/khachhang/${passengers[0].id}');
      final response = await http.put(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: jsonEncode(updatedData),
      );

      if (response.statusCode == 200) {
        final updatedPassenger = KhachHangModel.fromJson(json.decode(response.body));
        setState(() {
          passengers = [updatedPassenger];
          _nameController.text = updatedPassenger.name?.isNotEmpty == true ? updatedPassenger.name! : 'Chưa cung cấp';
          _emailController.text = updatedPassenger.email?.isNotEmpty == true ? updatedPassenger.email! : 'Chưa cung cấp';
          _cccdController.text = updatedPassenger.cccd?.isNotEmpty == true ? updatedPassenger.cccd! : 'Chưa cung cấp';
          _sdtController.text = updatedPassenger.sdt?.isNotEmpty == true ? updatedPassenger.sdt! : 'Chưa cung cấp';
          _selectedNgaySinh = updatedPassenger.ngaySinh;
          _ngaySinhController.text = updatedPassenger.ngaySinh != null
              ? DateFormat('dd/MM/yyyy').format(updatedPassenger.ngaySinh!)
              : 'Chưa cung cấp';
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã cập nhật thông tin từ CCCD')),
        );
      } else if (response.statusCode == 401) {
        setState(() {
          errorMessage = 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.';
        });
        final prefs = await SharedPreferences.getInstance();
        await prefs.remove('token');
        Navigator.pushReplacementNamed(context, '/login_screen');
      } else {
        debugPrint('Failed to update passenger: ${response.statusCode} - ${response.body}');
        setState(() {
          errorMessage = 'Cập nhật thất bại: ${response.statusCode}';
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Cập nhật thất bại')),
        );
      }
    } catch (e) {
      debugPrint('Error updating passenger: $e');
      setState(() {
        errorMessage = 'Lỗi: ${e.toString()}';
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lỗi khi cập nhật')),
      );
    } finally {
      setState(() {
        isLoadingPassengers = false;
      });
    }
  }

  Future<void> _pickAndScanImage() async {
    try {
      final picker = ImagePicker();
      final pickedFile = await picker.pickImage(source: ImageSource.gallery);

      if (pickedFile != null) {
        setState(() {
          _selectedImage = File(pickedFile.path);
        });

        // Scan QR code from the image
        String? qrData = await QrCodeToolsPlugin.decodeFrom(pickedFile.path);
        if (qrData != null) {
          debugPrint('QR Code Data: $qrData');
          _processQrData(qrData);
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Không tìm thấy mã QR trong ảnh')),
          );
        }
      }
    } catch (e) {
      debugPrint('Error scanning QR code: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lỗi khi quét mã QR')),
      );
    }
  }

  void _processQrData(String qrData) {
    try {
      // Assuming QR code format: cccd|name|ngaySinh (e.g., 123456789|Nguyen Van A|13092003)
      final parts = qrData.split('|');
      if (parts.length >= 3) {
        // Parse ngaySinh from DDMMYYYY to DateTime
        String ngaySinhRaw = parts[3]; // Adjusted index based on QR format
        if (ngaySinhRaw.length == 8) {
          String day = ngaySinhRaw.substring(0, 2);
          String month = ngaySinhRaw.substring(2, 4);
          String year = ngaySinhRaw.substring(4, 8);
          String formattedDate = '$year-$month-$day';
          _selectedNgaySinh = DateTime.tryParse(formattedDate);
        } else {
          _selectedNgaySinh = null;
        }

        setState(() {
          _cccdController.text = parts[0].isNotEmpty ? parts[0] : 'Chưa cung cấp';
          _nameController.text = parts[1].isNotEmpty ? parts[2] : 'Chưa cung cấp';
          _ngaySinhController.text = _selectedNgaySinh != null
              ? DateFormat('dd/MM/yyyy').format(_selectedNgaySinh!)
              : 'Chưa cung cấp';
        });
        // Automatically update profile with QR data
        updateUserProfile();
      } else {
        throw Exception('Invalid QR data format');
      }
    } catch (e) {
      debugPrint('Error parsing QR data: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Dữ liệu mã QR không hợp lệ')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey.shade100,
      appBar: AppBar(
        title: const Text('Quản lý thông tin tài khoản'),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
      ),
      body: SafeArea(
        child: isLoadingPassengers
            ? const Center(child: CircularProgressIndicator())
            : errorMessage != null
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(errorMessage!),
                        const SizedBox(height: 16),
                        ElevatedButton(
                          onPressed: fetchUserProfile,
                          child: const Text('Thử lại'),
                        ),
                      ],
                    ),
                  )
                : passengers.isEmpty
                    ? const Center(child: Text('Không có thông tin khách hàng'))
                    : SingleChildScrollView(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Avatar và thông tin cơ bản
                            Row(
                              children: [
                                Container(
                                  width: 80,
                                  height: 80,
                                  decoration: BoxDecoration(
                                    color: Colors.grey.shade300,
                                    shape: BoxShape.circle,
                                    image: _selectedImage != null
                                        ? DecorationImage(
                                            image: FileImage(_selectedImage!),
                                            fit: BoxFit.cover,
                                          )
                                        : null,
                                  ),
                                  child: _selectedImage == null
                                      ? Center(
                                          child: Text(
                                            passengers[0].name?.isNotEmpty == true
                                                ? passengers[0].name!.substring(0, passengers[0].name!.length > 1 ? 2 : 1).toLowerCase()
                                                : 'th',
                                            style: const TextStyle(fontSize: 32, color: Colors.black),
                                          ),
                                        )
                                      : null,
                                ),
                                const SizedBox(width: 16),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        passengers[0].name?.isNotEmpty == true ? passengers[0].name! : 'Khách hàng',
                                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                                      ),
                                      const SizedBox(height: 4),
                                      const Text(
                                        'Đã đăng nhập',
                                        style: TextStyle(fontSize: 14, color: Colors.grey),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 24),

                            // Thông báo chỉ cập nhật qua CCCD
                            const Text(
                              'Vui lòng tải lên CCCD để cập nhật thông tin cá nhân.',
                              style: TextStyle(fontSize: 14, color: Colors.grey),
                            ),
                            const SizedBox(height: 16),

                            // Button to upload CCCD
                            Center(
                              child: ElevatedButton.icon(
                                onPressed: _pickAndScanImage,
                                icon: const Icon(Icons.upload_file),
                                label: const Text('Tải lên CCCD'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.blue,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 24),

                            // Thông tin cá nhân (read-only)
                            const Text(
                              'Thông tin cá nhân',
                              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(height: 16),
                            _buildTextField('ID', initialValue: passengers[0].id, readOnly: true),
                            const SizedBox(height: 16),
                            _buildTextField('Họ và tên', controller: _nameController, readOnly: true),
                            const SizedBox(height: 16),
                            _buildTextField('Email', controller: _emailController, readOnly: true),
                            const SizedBox(height: 16),
                            _buildTextField('CCCD', controller: _cccdController, readOnly: true),
                            const SizedBox(height: 16),
                            _buildTextField('Ngày sinh', controller: _ngaySinhController, readOnly: true),
                            const SizedBox(height: 16),
                            _buildTextField('Số điện thoại', controller: _sdtController, readOnly: true),
                          ],
                        ),
                      ),
      ),
    );
  }

  Widget _buildTextField(String label, {String? initialValue, TextEditingController? controller, bool readOnly = false}) {
    return TextFormField(
      controller: controller,
      initialValue: controller == null ? initialValue : null,
      readOnly: readOnly,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
        ),
        filled: true,
        fillColor: Colors.white,
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: BorderSide(color: Colors.grey.shade300),
        ),
      ),
    );
  }
}