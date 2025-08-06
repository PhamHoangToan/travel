import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:http/http.dart' as http;
import 'package:syncfusion_flutter_datepicker/datepicker.dart';
import 'dart:convert';
import 'package:travel_app/config.dart';
import 'package:travel_app/core/constants/color_constants.dart';
import 'package:travel_app/core/constants/dismension_constants.dart';
import 'package:travel_app/core/extension/date_ext.dart';
import 'package:travel_app/helpers/asset_helper.dart';
import 'package:travel_app/representation/screen/hotel_screen.dart';
import 'package:travel_app/representation/widgets/app_bar_container.dart';
import 'package:travel_app/representation/widgets/button_widget.dart';
import 'package:travel_app/representation/widgets/item_booking_widget.dart';
import 'package:travel_app/representation/widgets/item_guest_and_room.dart';
import 'package:travel_app/services/HotelService.dart';
import 'package:travel_app/Data/model/hotel_model.dart';

class CombinedHotelBookingScreen extends StatefulWidget {
  static const String routeName = '/combined_hotel_booking_screen';

  @override
  _CombinedHotelBookingScreenState createState() =>
      _CombinedHotelBookingScreenState();
}

class _CombinedHotelBookingScreenState
    extends State<CombinedHotelBookingScreen> {
  String? selectedDestination;
  String guestAndRoomDescription = '2 Adults, 0 Children';
  DateTime? startDate;
  DateTime? endDate;
  String? dateSelected;
  int guestCount = 2;
  int roomCount = 1;
  int numAdults = 2;
  int numChildren = 0;

  bool showDatePicker = false;
  bool showGuestRoomPicker = false;
  bool showDestinationPicker = false;
  bool isLoadingDestinations = false;
  bool isSearching = false;
  List<String> destinations = [];

  final GlobalKey _datePickerKey = GlobalKey();

  @override
  void initState() {
    super.initState();
    fetchDestinations();
  }

  void fetchDestinations() {
    destinations = [
      'TP.HCM',
      'Hà Nội',
      'Đà Nẵng',
      'Cần Thơ',
      'Nha Trang',
      'Vũng Tàu',
      'Huế',
      'Hội An',
      'Đà Lạt',
      'Phú Quốc',
      'Quảng Ninh',
      'Hải Phòng',
      'Buôn Ma Thuột',
      'Bình Dương',
      'Bình Định',
    ];
    destinations.sort();
    setState(() {
      isLoadingDestinations = false;
    });
  }

  Future<void> bookHotel() async {
    if (startDate == null || endDate == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Please select check-in and check-out dates')),
      );
      return;
    }

    try {
      final response = await http.post(
        Uri.parse('${Config.apiURL}/book'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'startDate': startDate!.toIso8601String(),
          'endDate': endDate!.toIso8601String(),
          'guests': guestCount,
          'rooms': roomCount,
          'destination': selectedDestination,
        }),
      );

      if (response.statusCode == 200) {
        final responseData = json.decode(response.body);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text('Booking successful: ${responseData['message']}')),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Booking failed: ${response.body}')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Booking error: $e')),
      );
    }
  }

  Future<void> searchHotels() async {
    if (selectedDestination == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng chọn điểm đến')),
      );
      return;
    }

    if (startDate == null || endDate == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Vui lòng chọn ngày check-in và check-out')),
      );
      return;
    }

    setState(() {
      isSearching = true;
    });

    try {
      final url = Uri.parse(
          '${Config.apiURL}/available?destination=$selectedDestination&startDate=${startDate!.toIso8601String()}&endDate=${endDate!.toIso8601String()}&numAdults=$numAdults&numChildren=$numChildren');

      final response = await http.get(url);

      if (response.statusCode == 200) {
        final data = json.decode(response.body);

        if (data is List && data.isNotEmpty) {
          Navigator.of(context).pushNamed(
            HotelScreen.routeName,
            arguments: {
              'hotels': data,
              'destination': selectedDestination,
              'startDate': startDate,
              'endDate': endDate,
              'guestAndRoom':
                  '$numAdults Adults, $numChildren Children',
              'suggestions': [],
            },
          );
        } else if (data is Map<String, dynamic>) {
          final suggestions = data['suggestions'] as List<dynamic>? ?? [];
          final message = data['message'] ?? 'Không tìm thấy khách sạn phù hợp';

          if (suggestions.isNotEmpty) {
            Navigator.of(context).pushNamed(
              HotelScreen.routeName,
              arguments: {
                'hotels': [],
                'suggestions': suggestions,
                'destination': selectedDestination,
                'startDate': startDate,
                'endDate': endDate,
                'guestAndRoom':
                    '$numAdults Adults, $numChildren Children',
                'message': message,
              },
            );
          } else {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(message)),
            );
          }
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Không tìm thấy khách sạn phù hợp')),
          );
        }
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Không tìm thấy khách sạn hoặc lỗi server')),
        );
      }
    } catch (e) {
      print('Lỗi: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Không thể kết nối đến server')),
      );
    } finally {
      setState(() {
        isSearching = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Hotel Booking'),
        backgroundColor: Colors.blue,
      ),
      body: Stack(
        children: [
          SingleChildScrollView(
            child: Column(
              children: [
                Padding(
                  padding: EdgeInsets.symmetric(
                      vertical: kMediumPadding, horizontal: kMediumPadding),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ItemBookingWidget(
                        icon: AssetHelper.icoLocation,
                        title: 'Destination',
                        description:
                            selectedDestination ?? 'Select your destination',
                        onTap: () {
                          setState(() {
                            showDestinationPicker = !showDestinationPicker;
                            showDatePicker = false;
                            showGuestRoomPicker = false;
                          });
                        },
                      ),
                      if (showDestinationPicker) _buildDestinationDropdown(),
                      SizedBox(height: kMediumPadding * 2),
                      ItemBookingWidget(
                        key: _datePickerKey,
                        icon: AssetHelper.icoCalendar,
                        title: 'Select Date',
                        description: dateSelected ?? 'Select your travel dates',
                        onTap: () {
                          setState(() {
                            showDatePicker = !showDatePicker;
                            showDestinationPicker = false;
                            showGuestRoomPicker = false;
                          });
                        },
                      ),
                      if (showDatePicker)
                        _buildDatePicker(context), // Pass context for positioning
                      SizedBox(height: kMediumPadding * 2),
                      ItemBookingWidget(
                        icon: AssetHelper.icoBed,
                        title: 'Guest and Room',
                        description: guestAndRoomDescription,
                        onTap: () {
                          setState(() {
                            showGuestRoomPicker = !showGuestRoomPicker;
                            showDatePicker = false;
                            showDestinationPicker = false;
                          });
                        },
                      ),
                      if (showGuestRoomPicker) _buildGuestRoomPicker(),
                      SizedBox(height: kMediumPadding * 2),
                      ButtonWidget(
                        title: 'Search Hotels',
                        ontap: searchHotels,
                      ),
                      SizedBox(height: kMediumPadding),
                      ButtonWidget(
                        title: 'Book Now',
                        ontap: bookHotel,
                      ),
                      SizedBox(height: kMediumPadding * 2),
                    ],
                  ),
                ),
              ],
            ),
          ),
          if (isSearching || isLoadingDestinations)
            Container(
              color: Colors.black.withOpacity(0.3),
              child: Center(
                child: CircularProgressIndicator(),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildDestinationDropdown() {
    return Container(
      margin: EdgeInsets.only(top: 8),
      padding: EdgeInsets.all(kMediumPadding),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: Colors.grey.shade300),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: destinations
            .map((district) => ListTile(
                  leading: Icon(Icons.location_on_outlined, color: Colors.red),
                  title: Text(district),
                  tileColor:
                      selectedDestination == district ? Colors.blue[50] : null,
                  onTap: () {
                    setState(() {
                      selectedDestination = district;
                      showDestinationPicker = false;
                    });
                  },
                ))
            .toList(),
      ),
    );
  }
Widget _buildDatePicker(BuildContext context) {
  return AnimatedContainer(
    duration: Duration(milliseconds: 300),
    curve: Curves.easeInOut,
    margin: EdgeInsets.only(top: 8, left: 16, right: 16),
    decoration: BoxDecoration(
      gradient: LinearGradient(
        colors: [Colors.white, Colors.grey[50]!],
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
      ),
      borderRadius: BorderRadius.circular(16),
      boxShadow: [
        BoxShadow(
          color: Colors.black.withOpacity(0.1),
          blurRadius: 12,
          spreadRadius: 2,
          offset: Offset(0, 4),
        ),
      ],
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: EdgeInsets.symmetric(
              horizontal: kMediumPadding, vertical: kDefaultPadding),
          decoration: BoxDecoration(
            color: ColorPalette.yellowColor.withOpacity(0.1),
            borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Choose Your Dates',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w600,
                  color: Colors.grey[800],
                ),
              ),
              IconButton(
                icon: Icon(Icons.close, color: Colors.grey[600]),
                onPressed: () {
                  setState(() {
                    showDatePicker = false;
                  });
                },
              ),
            ],
          ),
        ),
        Padding(
          padding: EdgeInsets.all(kMediumPadding),
          child: SfDateRangePicker(
            view: DateRangePickerView.month,
            selectionMode: DateRangePickerSelectionMode.range,
            monthViewSettings:
                DateRangePickerMonthViewSettings(firstDayOfWeek: 1),
            selectionColor: ColorPalette.yellowColor,
            selectionTextStyle: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
            startRangeSelectionColor: ColorPalette.yellowColor,
            endRangeSelectionColor: ColorPalette.yellowColor,
            rangeSelectionColor: ColorPalette.yellowColor.withOpacity(0.3),
            todayHighlightColor: ColorPalette.yellowColor,
            headerStyle: DateRangePickerHeaderStyle(
              textStyle: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Colors.grey[800],
              ),
            ),
            minDate: DateTime.now(),
            onSelectionChanged: (args) {
              if (args.value is PickerDateRange) {
                setState(() {
                  startDate = args.value.startDate;
                  endDate = args.value.endDate ?? args.value.startDate;
                });
              }
            },
          ),
        ),
        Padding(
          padding: EdgeInsets.symmetric(
              horizontal: kMediumPadding, vertical: kDefaultPadding),
          child: Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: ColorPalette.yellowColor,
                    foregroundColor: Colors.white,
                    padding: EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    elevation: 2,
                  ),
                  onPressed: () {
                    if (startDate != null) {
                      setState(() {
                        dateSelected =
                            '${startDate!.getStartDate} - ${endDate?.getEndDate ?? startDate!.getEndDate}';
                        showDatePicker = false;
                      });
                    }
                  },
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.check_circle_outline, size: 20),
                      SizedBox(width: 8),
                      Text(
                        'Confirm',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(width: kMediumPadding),
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.grey[600],
                    side: BorderSide(color: Colors.grey[300]!),
                    padding: EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  onPressed: () {
                    setState(() {
                      showDatePicker = false;
                    });
                  },
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.cancel_outlined, size: 20),
                      SizedBox(width: 8),
                      Text(
                        'Cancel',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}
  Widget _buildGuestRoomPicker() {
    return Container(
      margin: EdgeInsets.only(top: 8),
      padding: EdgeInsets.all(kMediumPadding),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(kMediumPadding),
        boxShadow: [
          BoxShadow(color: Colors.black12, blurRadius: 10, spreadRadius: 2),
        ],
      ),
      child: Column(
        children: [
          Text('Guest and Room',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          SizedBox(height: kMediumPadding * 1.5),
          ItemGuestAndRoom(
            icon: AssetHelper.icoGuest,
            inniData: numAdults,
            title: 'Adults',
            onChanged: (int value) {
              setState(() {
                numAdults = value;
                guestCount = numAdults + numChildren;
              });
            },
          ),
          SizedBox(height: kMediumPadding),
          ItemGuestAndRoom(
            icon: AssetHelper.icoGuest,
            inniData: numChildren,
            title: 'Children',
            onChanged: (int value) {
              setState(() {
                numChildren = value;
                guestCount = numAdults + numChildren;
              });
            },
          ),
         
          SizedBox(height: kMediumPadding),
          Row(
            children: [
              Expanded(
                child: ButtonWidget(
                  title: 'Select',
                  ontap: () {
                    setState(() {
                      guestAndRoomDescription =
                          '$numAdults Adults, $numChildren Children, $roomCount Room';
                      showGuestRoomPicker = false;
                    });
                  },
                ),
              ),
              SizedBox(width: kMediumPadding),
              Expanded(
                child: ButtonWidget(
                  title: 'Cancel',
                  ontap: () {
                    setState(() {
                      showGuestRoomPicker = false;
                    });
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}