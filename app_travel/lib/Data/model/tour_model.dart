class TourModel {
  final String id;
  final String tourId;
  final String tourName;
  final String description;
  final String? image;
  final double price;
  final int duration;
  final DateTime startDate;
  final DateTime? endDate;
  final String departureLocation;
  final int availableSlots;
  final String transportCompanyId;
  final String? scheduleId;
  final List<String> destinationIds;
  final String? guideName;
  final String status;
  final DateTime createdAt;
  final DateTime updatedAt;
   final double priceTour;
  final String? optionId;
  final String? optionTitle;
  final double? optionPrice;

  final int quantity;
  final String? selectedOptionId;
  final int? selectedQuantity;

  final int? adultCount;
  final int? childCount;

  final double totalAmount;        
  final String paymentMethod;      

  TourModel({
    required this.id,
    required this.tourId,
    required this.tourName,
    required this.description,
    this.image,
    required this.price,
    required this.priceTour,
    required this.duration,
    required this.startDate,
    this.endDate,
    required this.departureLocation,
    required this.availableSlots,
    required this.transportCompanyId,
    this.scheduleId,
    required this.destinationIds,
    this.guideName,
    required this.status,
    required this.createdAt,
    required this.updatedAt,
    this.optionId,
    this.optionTitle,
    this.optionPrice,
    required this.quantity,
    this.selectedOptionId,
    this.selectedQuantity,
    this.adultCount,
    this.childCount,
    required this.totalAmount,
    required this.paymentMethod,
  });

  factory TourModel.fromJson(Map<String, dynamic> json) {
    final optionIdRaw = json['optionId'];
    final optionId = optionIdRaw is Map
        ? optionIdRaw['_id']?.toString()
        : optionIdRaw?.toString();
    final optionTitle = json['optionTitle']?.toString() ??
        (optionIdRaw is Map ? optionIdRaw['title']?.toString() : null);
    final optionPrice = json['optionPrice'] != null
        ? (json['optionPrice'] as num?)?.toDouble()
        : (optionIdRaw is Map ? (optionIdRaw['price'] as num?)?.toDouble() : null);

    final quantity = json['quantity'] is int ? json['quantity'] : 1;
    final selectedQuantity = json['selectedQuantity'] is int
        ? json['selectedQuantity']
        : quantity;

    final adultCount = json['adultCount'] is int ? json['adultCount'] : 0;
    final childCount = json['childCount'] is int ? json['childCount'] : 0;

    final calculatedPrice = (optionPrice ?? 0) * (adultCount + childCount * 0.5);

    return TourModel(
      id: json['_id']?.toString() ?? '',
      tourId: json['tourId']?.toString() ?? '',
      tourName: json['tourName']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      image: json['image']?.toString(),
      price: calculatedPrice,
      duration: json['duration'] ?? 0,
      startDate: json['startDate'] != null
          ? DateTime.tryParse(json['startDate'].toString()) ?? DateTime.now()
          : DateTime.now(),
      endDate: json['endDate'] != null
          ? DateTime.tryParse(json['endDate'].toString())
          : null,
      departureLocation: json['departureLocation']?.toString() ?? '',
      availableSlots: json['availableSlots'] ?? 0,
      transportCompanyId: json['transportCompanyId'] is Map
          ? json['transportCompanyId']['_id']?.toString() ?? ''
          : json['transportCompanyId']?.toString() ?? '',
      scheduleId: json['scheduleId']?.toString(),
      destinationIds: (json['destinationIds'] as List?)
              ?.map((e) => e.toString())
              .toList() ??
          [],
      guideName: json['guideName']?.toString(),
      status: json['status']?.toString() ?? 'Available',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
      optionId: optionId,
      selectedOptionId: json['selectedOptionId']?.toString() ?? optionId,
      optionTitle: optionTitle,
      optionPrice: optionPrice,
      quantity: quantity,
      selectedQuantity: selectedQuantity,
      adultCount: adultCount,
      childCount: childCount,
      totalAmount: (json['totalAmount'] as num?)?.toDouble() ?? calculatedPrice,
      paymentMethod: json['paymentMethod']?.toString() ?? 'Không rõ',
      priceTour: ((optionPrice ?? json['price']) as num?)?.toDouble() ?? 0.0,

    );
  }

  factory TourModel.empty() {
    return TourModel(
      id: '',
      tourId: '',
      tourName: '',
      description: '',
      image: null,
      price: 0.0,
      priceTour: 0.0,
      duration: 0,
      startDate: DateTime.now(),
      endDate: null,
      departureLocation: '',
      availableSlots: 0,
      transportCompanyId: '',
      scheduleId: null,
      destinationIds: [],
      guideName: null,
      status: 'Available',
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
      optionId: null,
      optionTitle: null,
      optionPrice: null,
      quantity: 1,
      selectedOptionId: null,
      selectedQuantity: null,
      adultCount: null,
      childCount: null,
      totalAmount: 0.0,
      paymentMethod: 'Không rõ',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'tourId': tourId,
      'tourName': tourName,
      'description': description,
      'image': image,
      'price': price,
      'duration': duration,
      'startDate': startDate.toIso8601String(),
      'endDate': endDate?.toIso8601String(),
      'departureLocation': departureLocation,
      'availableSlots': availableSlots,
      'transportCompanyId': transportCompanyId,
      'scheduleId': scheduleId,
      'destinationIds': destinationIds,
      'guideName': guideName,
      'status': status,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
      'optionId': optionId,
      'optionTitle': optionTitle,
      'optionPrice': optionPrice,
      'selectedOptionId': selectedOptionId,
      'selectedQuantity': selectedQuantity,
      'quantity': quantity,
      'adultCount': adultCount,
      'childCount': childCount,
      'totalAmount': totalAmount,             
      'paymentMethod': paymentMethod,         
    };
  }
}
