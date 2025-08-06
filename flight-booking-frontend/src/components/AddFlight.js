import React, { useState } from 'react';
import axios from 'axios';

const InputField = ({ label, name, value, onChange, type = "text", required = true }) => (
  <div className="input-field">
    <label>{label}</label>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      required={required}
    />
  </div>
);

const AddFlight = () => {
  const [formData, setFormData] = useState({
    maChuyenBay: '',
    hangHangKhong: '',
    diemDi: '',
    diemDen: '',
    ngayGioKhoiHanh: '',
    thoiGianBay: '',
    tongSoGhe: '',
    soGheConLai: '',
    giaVe: '',
    trangThai: '',
    return: false,
  });

  const [seats, setSeats] = useState([]);
  const [seatInput, setSeatInput] = useState({
    seatNumber: '',
    seatClass: 'Economy',
    price: '',
    isAvailable: true,
    seatImageFile: null
  });
  const [image, setImage] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    setImage(e.target.files[0]);
  };

  const handleSeatInputChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'seatImageFile') {
      setSeatInput(prev => ({ ...prev, seatImageFile: files[0] }));
    } else {
      setSeatInput(prev => ({
        ...prev,
        [name]: name === 'price' ? Number(value) : value
      }));
    }
  };

  const addSeat = () => {
    const { seatNumber, seatClass, price, seatImageFile } = seatInput;
    if (!seatNumber || !seatClass || !price || !seatImageFile) return;
    setSeats(prev => [...prev, seatInput]);
    setSeatInput({
      seatNumber: '',
      seatClass: 'Economy',
      price: '',
      isAvailable: true,
      seatImageFile: null
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });

    const seatsData = seats.map(seat => ({
      seatNumber: seat.seatNumber,
      seatClass: seat.seatClass,
      price: seat.price,
      isAvailable: seat.isAvailable
    }));

    data.append('seats', JSON.stringify(seatsData));

    if (image) data.append('flightImage', image);

    // Append seat image files
    seats.forEach((seat, index) => {
      if (seat.seatImageFile) {
        data.append('seatImages', seat.seatImageFile);
      }
    });

    try {
      const res = await axios.post('http://localhost:5000/api/flights', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      });
      alert('Chuyến bay đã được thêm thành công!');
      setFormData({
        maChuyenBay: '',
        hangHangKhong: '',
        diemDi: '',
        diemDen: '',
        ngayGioKhoiHanh: '',
        thoiGianBay: '',
        tongSoGhe: '',
        soGheConLai: '',
        giaVe: '',
        trangThai: '',
        return: false,
      });
      setSeats([]);
      setImage(null);
    } catch (err) {
      console.error('Thêm chuyến bay thất bại:', err);
      alert('Thêm chuyến bay thất bại!');
    }
  };

  return (
    <div className="add-flight-container">
      <h2 className="form-title">Add Flight</h2>
      <form onSubmit={handleSubmit} className="add-flight-form">
        <InputField label="Flight Code" name="maChuyenBay" value={formData.maChuyenBay} onChange={handleChange} />
        <InputField label="Airline" name="hangHangKhong" value={formData.hangHangKhong} onChange={handleChange} />
        <InputField label="Departure" name="diemDi" value={formData.diemDi} onChange={handleChange} />
        <InputField label="Arrival" name="diemDen" value={formData.diemDen} onChange={handleChange} />
        <InputField label="Departure Date and Time" name="ngayGioKhoiHanh" value={formData.ngayGioKhoiHanh} onChange={handleChange} type="datetime-local" />
        <InputField label="Flight Duration (minutes)" name="thoiGianBay" value={formData.thoiGianBay} onChange={handleChange} type="number" />
        <InputField label="Total Seats" name="tongSoGhe" value={formData.tongSoGhe} onChange={handleChange} type="number" />
        <InputField label="Remaining Seats" name="soGheConLai" value={formData.soGheConLai} onChange={handleChange} type="number" />
        <InputField label="Ticket Price (Base)" name="giaVe" value={formData.giaVe} onChange={handleChange} type="number" />
        <InputField label="Status" name="trangThai" value={formData.trangThai} onChange={handleChange} />
        <div className="input-field">
          <label>Is Return Flight</label>
          <input type="checkbox" name="return" checked={formData.return} onChange={handleChange} />
        </div>

        <div className="input-field">
          <label>Flight Image</label>
          <input type="file" onChange={handleImageChange} />
        </div>

        <hr />

        <h3>Seats</h3>
        <div className="seat-input">
          <input type="text" name="seatNumber" placeholder="Seat Number (e.g. A1)" value={seatInput.seatNumber} onChange={handleSeatInputChange} required />
          <select name="seatClass" value={seatInput.seatClass} onChange={handleSeatInputChange}>
            <option value="Economy">Economy</option>
            <option value="Business">Business</option>
            <option value="First">First</option>
          </select>
          <input type="number" name="price" placeholder="Seat Price" value={seatInput.price} onChange={handleSeatInputChange} required />
          <input type="file" name="seatImageFile" accept="image/*" onChange={handleSeatInputChange} />
          <button type="button" onClick={addSeat}>Add Seat</button>
        </div>

        <ul>
          {seats.map((seat, index) => (
            <li key={index}>
              {seat.seatNumber} - {seat.seatClass} - ${seat.price} - {seat.seatImageFile?.name}
            </li>
          ))}
        </ul>

        <div className="submit-btn-container">
          <button type="submit" className="submit-btn">Add Flight</button>
        </div>
      </form>
    </div>
  );
};

export default AddFlight;
