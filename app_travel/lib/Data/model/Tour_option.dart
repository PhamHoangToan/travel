class TourOption {
  final String id;
  final double? price;
  final String? title;

  TourOption({
    required this.id,
    this.price,
    this.title,
  });

  factory TourOption.fromJson(Map<String, dynamic> json) {
    return TourOption(
      id: json['_id']?.toString() ?? '',
      price: (json['price'] as num?)?.toDouble(),
      title: json['title']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'price': price,
      'title': title,
    };
  }
}