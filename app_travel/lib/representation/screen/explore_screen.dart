import 'package:flutter/material.dart';

class ExploreScreen extends StatelessWidget {
  static const String routeName = '/explore';

  const ExploreScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Khám phá'),
        backgroundColor: Colors.blueAccent,
      ),
      body: const Center(
        child: Text(
          'Chào mừng đến với trang Khám phá!',
          style: TextStyle(fontSize: 18),
        ),
      ),
    );
  }
}
