class Config {
  static const String appName = "Travel App";
  static const String apiHost = "192.168.1.12:3001";
  static const String apiBasePath = "/api";
  static const String apiURL = "http://" + apiHost + apiBasePath;
  static const String apiURLIMG = "http://" + apiHost;
  static const String registerAPI = "/khachhang/register";
  static const String loginAPI = "/khachhang/login";
  static const String userProfileAPI = "/user/profile";
  static const String donDatPhongAPI = "/don-dat-phong";
  static const String baseImageURL = "http://$apiHost/uploads";
  static const String bookingAPI1 = apiURL+"/book-flight"; 
  static const String bookingAPI2 = "http://10.0.2.2:5000/api/bookings"; 
}
