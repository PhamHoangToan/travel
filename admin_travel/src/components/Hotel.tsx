// src/pages/HotelManagement.tsx
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Collapse,
  Card,
  CardContent,
  TextField,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import PhotoCamera from "@mui/icons-material/PhotoCamera";
import { Config } from "../config";
import { MenuItem } from "@mui/material";
interface HotelOwner {
  _id: string;
  hoten: string;
}
interface Hotel {
  _id?: string;
  tenKS: string;
  diaChi: string;
  wifi: boolean;
  moTa: string;
  trangThai: string;
  hinhAnh: File | string;
  gia: number;
  soPhong: number;
  soSao: number;
  kinhDo: number;
  viDo: number;
  chuKhachSanId?: string;
  isLocked?: boolean;
}

const Hotel: React.FC = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [hotelForm, setHotelForm] = useState<Hotel>({
    tenKS: "",
    diaChi: "",
    wifi: false,
    moTa: "",
    trangThai: "",
    hinhAnh: "",
    gia: 0,
    soPhong: 0,
    soSao: 0,
    kinhDo: 0,
    viDo: 0,
    chuKhachSanId: "",
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [editingHotelId, setEditingHotelId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [hotelOwners, setHotelOwners] = useState<HotelOwner[]>([]);
  useEffect(() => {
    fetchHotels();
    fetchHotelOwners();
  }, []);

  const fetchHotels = async () => {
    try {
      const token = localStorage.getItem("token");
      console.log("🔐 Token gửi đi:", token); // In ra token để kiểm tra

      if (!token)
        throw new Error("⛔ Không tìm thấy token trong localStorage.");

      const response = await fetch(Config.apikhachsan, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `❌ Lỗi khi fetch: ${response.status}`
        );
      }

      const data = await response.json();
      setHotels(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("❌ Lỗi khi lấy danh sách khách sạn:", err.message);
    }
  };

  const toggleLockStatus = async (hotel: Hotel) => {
    try {
      const response = await fetch(`${Config.apikhachsan}/${hotel._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isLocked: !hotel.isLocked }),
      });

      if (response.ok) {
        fetchHotels();
      } else {
        alert("Không thể cập nhật trạng thái khóa.");
      }
    } catch (err) {
      console.error("Lỗi khi cập nhật trạng thái khóa:", err);
    }
  };

  const fetchHotelOwners = async () => {
    try {
      const response = await fetch(Config.apichukhachsan); // đảm bảo bạn có endpoint này
      const data = await response.json();
      setHotelOwners(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Lỗi khi tải chủ khách sạn:", err);
    }
  };

  const handleInputChange = (field: keyof Hotel, value: any) => {
    setHotelForm({ ...hotelForm, [field]: value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      handleInputChange("hinhAnh", file);
    }
  };

  const resetForm = () => {
    setHotelForm({
      tenKS: "",
      diaChi: "",
      wifi: false,
      moTa: "",
      trangThai: "",
      hinhAnh: "",
      gia: 0,
      soPhong: 0,
      soSao: 0,
      kinhDo: 0,
      viDo: 0,
    });
    setSelectedImage(null);
    setEditingHotelId(null);
    setShowForm(false);
  };

  const submitHotel = async () => {
    const formData = new FormData();
    Object.entries(hotelForm).forEach(([key, value]) => {
      if (key === "hinhAnh" && selectedImage) {
        formData.append("hinhAnh", selectedImage);
      } else {
        formData.append(key, String(value));
      }
    });

    try {
      const method = editingHotelId ? "PUT" : "POST";
      const url = editingHotelId
        ? `${Config.apikhachsan}/${editingHotelId}`
        : Config.apikhachsan;

      const response = await fetch(url, {
        method,
        body: formData,
      });

      if (response.ok) {
        fetchHotels();
        resetForm();
        alert(editingHotelId ? "Cập nhật thành công!" : "Thêm mới thành công!");
      } else {
        alert("Có lỗi xảy ra.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  const deleteHotel = async (id: string) => {
    try {
      const response = await fetch(`${Config.apikhachsan}/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchHotels();
        alert("Xóa thành công!");
      } else {
        alert("Lỗi khi xóa.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" mb={3}>
        Quản lý Khách Sạn
      </Typography>

      <Button
        variant="contained"
        startIcon={showForm ? <CloseIcon /> : <AddIcon />}
        sx={{ mb: 3, borderRadius: 2 }}
        onClick={() => setShowForm(!showForm)}
      >
        {showForm ? "Đóng Form" : "Thêm Khách Sạn"}
      </Button>

      <Collapse in={showForm}>
        <Card variant="outlined" sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" mb={2}>
              {editingHotelId ? "Cập nhật khách sạn" : "Thêm khách sạn mới"}
            </Typography>

            <Box
              component="form"
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                gap: 2,
              }}
            >
              <TextField
                label="Tên Khách Sạn"
                value={hotelForm.tenKS}
                onChange={(e) => handleInputChange("tenKS", e.target.value)}
              />
              <TextField
                label="Địa Chỉ"
                value={hotelForm.diaChi}
                onChange={(e) => handleInputChange("diaChi", e.target.value)}
              />
              <TextField
                label="Mô Tả"
                value={hotelForm.moTa}
                onChange={(e) => handleInputChange("moTa", e.target.value)}
              />
              <TextField
                label="Trạng Thái"
                value={hotelForm.trangThai}
                onChange={(e) => handleInputChange("trangThai", e.target.value)}
              />
              <TextField
                label="Giá"
                type="number"
                value={hotelForm.gia}
                onChange={(e) => handleInputChange("gia", +e.target.value)}
              />
              <TextField
                label="Số Phòng"
                type="number"
                value={hotelForm.soPhong}
                onChange={(e) => handleInputChange("soPhong", +e.target.value)}
              />
              <TextField
                label="Số Sao"
                type="number"
                value={hotelForm.soSao}
                onChange={(e) => handleInputChange("soSao", +e.target.value)}
              />
              <TextField
                label="Kinh Độ"
                type="number"
                value={hotelForm.kinhDo}
                onChange={(e) => handleInputChange("kinhDo", +e.target.value)}
              />
              <TextField
                label="Vĩ Độ"
                type="number"
                value={hotelForm.viDo}
                onChange={(e) => handleInputChange("viDo", +e.target.value)}
              />
              <TextField
                select
                label="Chủ Khách Sạn"
                value={hotelForm.chuKhachSanId || ""}
                onChange={(e) =>
                  handleInputChange("chuKhachSanId", e.target.value)
                }
                fullWidth
              >
                {hotelOwners.map((owner) => (
                  <MenuItem key={owner._id} value={owner._id}>
                    {owner.hoten}
                  </MenuItem>
                ))}
              </TextField>

              <Box sx={{ display: "flex", alignItems: "center", pl: 1 }}>
                <Checkbox
                  checked={hotelForm.wifi}
                  onChange={(e) => handleInputChange("wifi", e.target.checked)}
                />
                Wifi
              </Box>
              <label htmlFor="upload-hotel-img">
                <input
                  type="file"
                  id="upload-hotel-img"
                  hidden
                  accept="image/*"
                  onChange={handleImageChange}
                />
                <Button
                  fullWidth
                  variant="outlined"
                  component="span"
                  startIcon={<PhotoCamera />}
                >
                  Upload Hình Ảnh
                </Button>
              </label>
            </Box>

            <Box mt={3} display="flex" gap={2}>
              <Button variant="contained" color="primary" onClick={submitHotel}>
                {editingHotelId ? "Cập Nhật" : "Thêm Mới"}
              </Button>
              <Button variant="outlined" color="secondary" onClick={resetForm}>
                Hủy
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Collapse>

      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 2 }}>
        <Table className="min-w-full table-auto bg-white">
          <TableHead sx={{ backgroundColor: "#1976d2" }}>
            <TableRow>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Tên KS
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Địa chỉ
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Giá
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Số phòng
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Số sao
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Hành động
              </TableCell>
            </TableRow>
          </TableHead>
         <TableBody>
  {hotels.map((hotel) => (
    <React.Fragment key={hotel._id}>
      <TableRow hover sx={{ opacity: hotel.isLocked ? 0.5 : 1 }}>
        <TableCell>
          {hotel.tenKS} {hotel.isLocked ? "(Đã khóa)" : ""}
        </TableCell>
        <TableCell>{hotel.diaChi}</TableCell>
        <TableCell>{hotel.gia.toLocaleString()} VNĐ</TableCell>
        <TableCell>{hotel.soPhong}</TableCell>
        <TableCell>{hotel.soSao}</TableCell>
        <TableCell>
          <Button
            variant="outlined"
            color="warning"
            size="small"
            onClick={() => {
              setEditingHotelId(hotel._id || null);
              setHotelForm({ ...hotel });
              setShowForm(true);
            }}
          >
            Sửa
          </Button>{" "}
          <Button
            variant="outlined"
            size="small"
            color={hotel.isLocked ? "success" : "secondary"}
            onClick={() => toggleLockStatus(hotel)}
          >
            {hotel.isLocked ? "Mở khóa" : "Khóa"}
          </Button>
        </TableCell>
      </TableRow>
    </React.Fragment>
  ))}
</TableBody>

        </Table>
      </TableContainer>
    </Box>
  );
};

export default Hotel;
