import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class NotificationScreen extends StatefulWidget {
  final List<Map<String, dynamic>> notifications;

  const NotificationScreen({Key? key, required this.notifications}) : super(key: key);

  @override
  State<NotificationScreen> createState() => _NotificationScreenState();
}

class _NotificationScreenState extends State<NotificationScreen> {
  List<Map<String, dynamic>> _notifies = [];

  @override
  void initState() {
    super.initState();
    _loadNotifications();
  }

  Future<void> _loadNotifications() async {
    final prefs = await SharedPreferences.getInstance();
    final stored = prefs.getString('notifications');
    List<Map<String, dynamic>> saved = [];

    if (stored != null) {
      final List decoded = jsonDecode(stored);
      saved = decoded.map((e) => Map<String, dynamic>.from(e)).toList();
    }

    // Gộp thông báo mới vào danh sách nếu chưa tồn tại
    for (var newNotify in widget.notifications) {
      final exists = saved.any((n) => n['id'] == newNotify['id']);
      if (!exists) {
        saved.insert(0, {...newNotify, 'read': false});
      }
    }

    _notifies = saved;
    await _saveNotifications();
    setState(() {});
  }

  Future<void> _saveNotifications() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('notifications', jsonEncode(_notifies));
  }

  void _markAsRead(int index) async {
    if (!_notifies[index]['read']) {
      setState(() {
        _notifies[index]['read'] = true;
      });
      await _saveNotifications();
    }

    
  }

  Color _getNotificationColor(String status) {
    switch (status.toLowerCase()) {
      case 'accepted':
      case 'chấp nhận':
        return Colors.green.shade100;
      case 'rejected':
      case 'từ chối':
        return Colors.red.shade100;
      default:
        return Colors.grey.shade100;
    }
  }
@override
Widget build(BuildContext context) {
  return WillPopScope(
    onWillPop: () async {
      Navigator.pop(context, true); // báo cho màn hình trước reload
      return false; // chặn pop mặc định vì ta đã pop thủ công
    },
    child: Scaffold(
      appBar: AppBar(title: const Text('Thông báo')),
      body: _notifies.isEmpty
          ? const Center(child: Text('Không có thông báo nào'))
          : ListView.builder(
              itemCount: _notifies.length,
              itemBuilder: (context, index) {
                final notify = _notifies[index];
                final isRead = notify['read'] == true;
                final status = notify['status'] ?? '';

                return Card(
                  color: _getNotificationColor(status),
                  margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  child: ListTile(
                    leading: Icon(
                      isRead ? Icons.mark_email_read : Icons.mark_email_unread,
                      color: isRead ? Colors.grey : Colors.blue,
                    ),
                    title: Text(
                      notify['title'] ?? 'Không có tiêu đề',
                      style: TextStyle(
                        fontWeight: isRead ? FontWeight.normal : FontWeight.bold,
                      ),
                    ),
                    subtitle: Text(notify['message'] ?? ''),
                    trailing: !isRead
                        ? const Icon(Icons.circle, size: 10, color: Colors.red)
                        : null,
                    onTap: () => _markAsRead(index),
                  ),
                );
              },
            ),
    ),
  );
}
}