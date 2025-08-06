export class Config {
  static readonly apiHost: string = "192.168.1.12:3001";
  static readonly apiBasePath: string = "/api";
  static readonly apiURL: string = `http://${Config.apiHost}${Config.apiBasePath}`;
  static readonly apiURLIMG: string = `http://${Config.apiHost}`;
  static readonly apiKhachHang: string = `${Config.apiURL}/khachhang`;
  static readonly apichukhachsan: string = `${Config.apiURL}/chukhachsan`;
  static readonly apiChuDuThuyen: string = `${Config.apiURL}/chuduthuyen`;
  static readonly apiphong: string = `${Config.apiURL}/Phong`;
  static readonly apiLoaiphong: string = `${Config.apiURL}/loaiphong`;
  static readonly apibooking: string = `${Config.apiURL}/don-dat-phong`;
  static readonly apilogin: string = `${Config.apiURL}/admin`;
  static readonly apikhachsan: string = `${Config.apiURL}/khachsan`;
  static readonly apiDichVu: string = `${Config.apiURL}/dichvu`;
  static readonly apiflightBooking: string = `${Config.apiURL}/bookings`;
  static readonly imagePath: string = `${Config.apiURLIMG}/uploads`;
  static readonly apiCabins: string = `${Config.apiURL}/cabin`;
  static readonly apiYachts: string = `${Config.apiURL}/duthuyen`;
  static readonly apiItinerarys: string = `${Config.apiURL}/lichtrinh`;
  static readonly apiDonViVanChuyen: string = `${Config.apiURL}/donvivanchuyen`;
  static readonly apiCar: string = `${Config.apiURL}/car`;
  static readonly apiBookingCar: string = `${Config.apiURL}/carBooking`;
  static readonly apiTour: string = `${Config.apiURL}/tour`;
  static readonly apiDestination: string = `${Config.apiURL}/diadiemdulich`;
  static readonly apiTourOption: string = `${Config.apiURL}/tour-options`;
    static readonly apiThanhPho: string = `${Config.apiURL}/thanhpho`;
      static readonly apiTinTuc: string = `${Config.apiURL}/tintuc`;
}
