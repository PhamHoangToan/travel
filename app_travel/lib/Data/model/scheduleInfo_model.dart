class ScheduleInfo {
  final String id;
  final String? title;
  final String? description;
  final String? departurePort;
  final String? destinationPort;
  final DateTime? startDate;
  final DateTime? endDate;
  final String? status;
  final double? pricePerPerson;
  final int? maxGuests;
  final String? cabinId;
  final String? yachtId;

  ScheduleInfo({
    required this.id,
    this.title,
    this.description,
    this.departurePort,
    this.destinationPort,
    this.startDate,
    this.endDate,
    this.status,
    this.pricePerPerson,
    this.maxGuests,
    this.cabinId,
    this.yachtId,
  });

  factory ScheduleInfo.fromJson(Map<String, dynamic> json) {
    return ScheduleInfo(
      id: json['_id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'],
      departurePort: json['departurePort'],
      destinationPort: json['destinationPort'],
      startDate: json['startDate'] != null
          ? DateTime.tryParse(json['startDate']) ?? DateTime.now()
          : null,
      endDate: json['endDate'] != null
          ? DateTime.tryParse(json['endDate']) ?? DateTime.now()
          : null,
      status: json['status'],
      pricePerPerson:
          (json['pricePerPerson'] as num?)?.toDouble(),
      maxGuests: json['maxGuests'] is int
          ? json['maxGuests']
          : (json['maxGuests'] as num?)?.toInt(),
      cabinId: json['cabinId'] is Map
          ? json['cabinId']['_id']
          : json['cabinId']?.toString(),
      yachtId: json['yachtId'] is Map
          ? json['yachtId']['_id']
          : json['yachtId']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'title': title,
      'description': description,
      'departurePort': departurePort,
      'destinationPort': destinationPort,
      'startDate': startDate?.toIso8601String(),
      'endDate': endDate?.toIso8601String(),
      'status': status,
      'pricePerPerson': pricePerPerson,
      'maxGuests': maxGuests,
      'cabinId': cabinId,
      'yachtId': yachtId,
    };
  }
}
