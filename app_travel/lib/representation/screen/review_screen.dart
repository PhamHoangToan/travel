// danh_gia_screen.dart
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:travel_app/Data/model/review_model.dart';
import 'package:travel_app/services/ReviewService.dart';

class DanhGiaScreen extends StatefulWidget {
  final List<dynamic> danhGiaList;
  
final String idKhachSan;
  const DanhGiaScreen({Key? key, required this.danhGiaList,required this.idKhachSan}) : super(key: key);
@override
  State<DanhGiaScreen> createState() => _DanhGiaScreenState();
}

class _DanhGiaScreenState extends State<DanhGiaScreen> {
  final TextEditingController _binhLuanController = TextEditingController();
  int _rating = 5;
  bool _isLoading = false;
  String? _error;
  String? _idKhachHang;
  List<dynamic> _danhGiaList = [];

  @override
  void initState() {
    super.initState();
    _loadUser();
     _danhGiaList = List.from(widget.danhGiaList);
  }

  Future<void> _loadUser() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
        _idKhachHang = prefs.getString("userId") ?? "";
    });
  }

  Future<void> _submitDanhGia() async {
    if (_idKhachHang == null || _idKhachHang!.isEmpty) {
      setState(() {
        _error = "Không tìm thấy thông tin người dùng.";
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _error = null;
    });

    final result = await taoDanhGia(
      idKhachHang: _idKhachHang!,
      idKhachSan: widget.idKhachSan,
      rating: _rating,
      binhLuan: _binhLuanController.text,
    );

    setState(() {
      _isLoading = false;
    });

   if (result['statusCode'] == 201 && result['success'] == true) {
  setState(() {
   _danhGiaList.add(DanhGia(
  tenKhachHang: "Bạn",
  rating: _rating,
  binhLuan: _binhLuanController.text,
));

    _binhLuanController.clear();
    _rating = 5;
  });
} else {
  print("Lỗi đánh giá: $result");
  setState(() {
    _error = result['message'] ?? "Lỗi không xác định. Mã lỗi: ${result['statusCode']}";
  });
}

  }
 @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Đánh giá của khách")),
      body: SingleChildScrollView(
        child: Column(
          children: [
            
            _danhGiaList.isEmpty
                ? Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Text("Chưa có đánh giá nào cho khách sạn này."),
                  )
                : ListView.builder(
                    shrinkWrap: true,
                    physics: NeverScrollableScrollPhysics(),
                    itemCount: _danhGiaList.length,
                    itemBuilder: (context, index) {
                      final danhGia = _danhGiaList[index];
                      return Card(
                        elevation: 2,
                        margin: EdgeInsets.symmetric(vertical: 6, horizontal: 12),
                        child: ListTile(
                          title: Text(
                          danhGia.tenKhachHang,
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Text(danhGia.binhLuan),
                          trailing: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: List.generate(
                              danhGia.rating,
                              (i) => Icon(Icons.star, color: Colors.amber),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
            Divider(),
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                children: [
                  Text("Gửi đánh giá của bạn",
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (index) {
                      return IconButton(
                        icon: Icon(
                          index < _rating ? Icons.star : Icons.star_border,
                          color: Colors.amber,
                        ),
                        onPressed: () => setState(() {
                          _rating = index + 1;
                        }),
                      );
                    }),
                  ),
                  TextField(
                    controller: _binhLuanController,
                    maxLines: 3,
                    decoration: InputDecoration(
                      labelText: "Nhập bình luận (không bắt buộc)",
                      border: OutlineInputBorder(),
                    ),
                  ),
                  SizedBox(height: 10),
                  _isLoading
                      ? CircularProgressIndicator()
                      : ElevatedButton(
                          onPressed: _submitDanhGia,
                          child: Text("Gửi đánh giá"),
                        ),
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8.0),
                      child: Text(_error!, style: TextStyle(color: Colors.red)),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}