class RoomType {
  final String id; 
  final String tenPhong;
  final double soLuong;


  RoomType({
    required this.id,
    required this.tenPhong,
    required this.soLuong,
    
  });

  factory RoomType.fromJson(Map<String, dynamic> json) {
    return RoomType(
      id: json['_id'],
      tenPhong: json['tenPhong'],
     soLuong: (json['soLuong'] as num).toDouble(),
      
    );
  }
}
