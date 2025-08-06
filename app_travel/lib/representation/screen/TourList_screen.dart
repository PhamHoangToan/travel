import 'package:flutter/material.dart';
import 'package:travel_app/Data/model/tour_model.dart';
import 'package:travel_app/config.dart';
import 'package:travel_app/representation/screen/SamtenHills_screen.dart';
import 'package:travel_app/services/tour_service.dart';

class TourListScreen extends StatefulWidget {
  const TourListScreen({super.key});
  static const String routeName = '/tourList_screen';

  @override
  State<TourListScreen> createState() => _TourListScreenState();
}

class _TourListScreenState extends State<TourListScreen> {
  String selectedCity = '';
  late Future<List<String>> _citiesFuture;
  late Future<List<Map<String, dynamic>>> _toursFuture;
  bool _initialized = false;

  @override
  void initState() {
    super.initState();
    _citiesFuture = TourService.fetchCitiesWithTours();
    _citiesFuture.then((cities) {
      if (cities.isNotEmpty) {
        selectedCity = cities.first;
        _toursFuture = TourService.fetchToursByCity(selectedCity);
        setState(() {
          _initialized = true;
        });
      }
    });
  }

  void _onCityChanged(String city) {
    setState(() {
      selectedCity = city;
      _toursFuture = TourService.fetchToursByCity(city);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (!_initialized) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tour'),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
      ),
      body: Column(
        children: [
          Container(
            margin: const EdgeInsets.all(16),
            height: 160,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(12),
              image: const DecorationImage(
                image: AssetImage('assets/images/poster.jpeg'),
                fit: BoxFit.cover,
              ),
            ),
            alignment: Alignment.center,
            child: const Text(
              'Tặng ngàn voucher \nĐón đa trải nghiệm',
              textAlign: TextAlign.center,
              style: TextStyle(
                  fontSize: 18,
                  color: Colors.white,
                  fontWeight: FontWeight.bold),
            ),
          ),
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                FutureBuilder<List<String>>(
                  future: _citiesFuture,
                  builder: (context, snapshot) {
                    if (!snapshot.hasData) {
                      return const CircularProgressIndicator();
                    }

                    final cities = snapshot.data!;
                    return DropdownButton<String>(
                      value: selectedCity,
                      items: cities.map((city) {
                        return DropdownMenuItem<String>(
                          value: city,
                          child: Text(city,
                              style:
                                  const TextStyle(fontWeight: FontWeight.bold)),
                        );
                      }).toList(),
                      underline: const SizedBox(),
                      icon: const Icon(Icons.keyboard_arrow_down),
                      onChanged: (value) {
                        if (value != null) _onCityChanged(value);
                      },
                    );
                  },
                ),
                const SizedBox(width: 8),
                const Expanded(
                  child: TextField(
                    decoration: InputDecoration(
                      hintText: 'Thuê xe máy',
                      prefixIcon: Icon(Icons.search),
                      border: OutlineInputBorder(
                          borderRadius: BorderRadius.all(Radius.circular(8))),
                      contentPadding: EdgeInsets.symmetric(vertical: 0),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: const [
              _CategoryIcon(title: 'Khám phá', icon: Icons.explore),
              _CategoryIcon(title: 'Khuyến mãi', icon: Icons.percent),
              _CategoryIcon(title: 'Điểm tham quan', icon: Icons.location_on),
              _CategoryIcon(title: 'Tour', icon: Icons.hiking, selected: true),
              _CategoryIcon(title: 'Spa & Thư giãn', icon: Icons.spa),
            ],
          ),
          const SizedBox(height: 8),
          Expanded(
            child: FutureBuilder<List<Map<String, dynamic>>>(
              future: _toursFuture,
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(child: CircularProgressIndicator());
                }

                if (snapshot.hasError) {
                  return const Center(child: Text('Lỗi khi tải tour'));
                }

                final tours = snapshot.data!;
                if (tours.isEmpty) {
                  return const Center(child: Text('Không có tour nào'));
                }

                return GridView.count(
                  crossAxisCount: 2,
                  childAspectRatio: 0.68,
                  padding: const EdgeInsets.all(8),
                  children: tours.map((tour) => _TourCard(TourModel.fromJson(tour))).toList(),

                );
              },
            ),
          ),
        ],
      ),
      bottomNavigationBar: BottomAppBar(
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            TextButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.sort),
              label: const Text('Sắp xếp'),
            ),
            TextButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.filter_alt_outlined),
              label: const Text('Bộ lọc'),
            ),
          ],
        ),
      ),
    );
  }
}

class _CategoryIcon extends StatelessWidget {
  final String title;
  final IconData icon;
  final bool selected;

  const _CategoryIcon({
    required this.title,
    required this.icon,
    this.selected = false,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Icon(icon, color: selected ? Colors.blue : Colors.black),
        const SizedBox(height: 4),
        Text(title,
            style: TextStyle(color: selected ? Colors.blue : Colors.black)),
      ],
    );
  }
}
class _TourCard extends StatelessWidget {
  final TourModel tourModel;

  const _TourCard(this.tourModel, {super.key});

  @override
  Widget build(BuildContext context) {
    final String baseUrl = '${Config.apiURLIMG}';
  final String imagePath = tourModel.image ?? '';

    final String fullImageUrl =
        imagePath.startsWith('http') ? imagePath : '$baseUrl$imagePath';

    return Card(
      elevation: 3,
      margin: const EdgeInsets.all(6),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            children: [
              ClipRRect(
                borderRadius:
                    const BorderRadius.vertical(top: Radius.circular(8)),
                child: Image.network(
                  fullImageUrl,
                  width: double.infinity,
                  height: 120,
                  fit: BoxFit.cover,
                ),
              ),
              const Positioned(
                right: 8,
                top: 8,
                child: Icon(Icons.bookmark_border, color: Colors.white),
              )
            ],
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    tourModel.tourName,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const Spacer(),
                  Text(
                    '${tourModel.priceTour} VND',
                    style: const TextStyle(
                        color: Colors.deepOrange, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.pushNamed(
                          context,
                          SamtenHillsScreen.routeName,
                          arguments: tourModel,
                        );
                      },
                      style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 8)),
                      child: const Text('Xem vé'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
