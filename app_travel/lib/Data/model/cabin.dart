class Cabin {
  final String id;
  final String name;
  final String? description;
  final double price;
  final int capacity;
  final String status;
  final String yachtId;
  final List<String> amenities;
  final List<String> images;
  final double? area;
  final int? floor;
  final bool isSmokingAllowed;
  final bool isPetFriendly;
  final double rating;
  final int numReviews;

  Cabin({
    required this.id,
    required this.name,
    this.description,
    required this.price,
    required this.capacity,
    required this.status,
    required this.yachtId,
    required this.amenities,
    required this.images,
    this.area,
    this.floor,
    required this.isSmokingAllowed,
    required this.isPetFriendly,
    required this.rating,
    required this.numReviews,
  });

  factory Cabin.fromJson(Map<String, dynamic> json) {
    return Cabin(
      id: json['_id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'],
      price: (json['price'] ?? 0).toDouble(),
      capacity: (json['capacity'] ?? 0) as int,
      status: json['status'] ?? '',
      yachtId: json['yachtId'] ?? '',
      amenities: List<String>.from(json['amenities'] ?? []),
      images: List<String>.from(json['images'] ?? []),
      area: (json['area'] as num?)?.toDouble(),
      floor: json['floor'] as int?, // nullable int
      isSmokingAllowed: json['isSmokingAllowed'] ?? false,
      isPetFriendly: json['isPetFriendly'] ?? false,
      rating: (json['rating'] as num?)?.toDouble() ?? 0.0,
      numReviews: (json['numReviews'] ?? 0) as int,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'name': name,
      'description': description,
      'price': price,
      'capacity': capacity,
      'status': status,
      'yachtId': yachtId,
      'amenities': amenities,
      'images': images,
      'area': area,
      'floor': floor,
      'isSmokingAllowed': isSmokingAllowed,
      'isPetFriendly': isPetFriendly,
      'rating': rating,
      'numReviews': numReviews,
    };
  }

  factory Cabin.empty() {
    return Cabin(
      id: '',
      name: '',
      price: 0,
      capacity: 0,
      status: '',
      yachtId: '',
      amenities: [],
      images: [],
      isSmokingAllowed: false,
      isPetFriendly: false,
      rating: 0,
      numReviews: 0,
    );
  }
}
