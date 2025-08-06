import React, { useState, useEffect, useCallback } from "react";
import { Config } from "../config";
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Snackbar,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  IconButton,
  TableContainer,
  Collapse,
} from "@mui/material";
import { Delete, Edit, Visibility } from "@mui/icons-material";

interface Hotel {
  _id: string;
  email: string;
  matKhau: string;
  hoten: string;
  cccd: string;
  ngaySinh: string;
  sdt: string;
  role?: string;
  thoiGianHopDongBatDau?: string;
  thoiGianHopDongKetThuc?: string;
  isLocked?: boolean;
}

interface Booking {
  _id: string;
  userId: {
    _id: string;
    email: string;
    name?: string;
    sdt?: string;
  };
  hotelId: {
    _id: string;
    tenKS: string;
  };
  roomId: {
    _id: string;
    tenPhong: string;
  };
  startDate: string;
  endDate: string;
  totalPrice: number;
}

const HotelManagement: React.FC = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [formData, setFormData] = useState<Partial<Hotel> | null>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });
  const [openBookingsId, setOpenBookingsId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchHotels();
  }, []);

  const fetchHotels = useCallback(async () => {
    try {
      const response = await fetch(Config.apichukhachsan);
      const data: Hotel[] = await response.json();
      setHotels(data);
    } catch (error) {
      console.error("Error fetching hotels:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi tải dữ liệu khách sạn",
        severity: "error",
      });
    }
  }, []);

  const fetchBookingsByHotelOwner = async (idChuKhachSan: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${Config.apiURL}/chu-khach-san/${idChuKhachSan}/bookings`
      );
      if (response.ok) {
        const data = await response.json();
        setBookings(data);
        setOpenBookingsId(idChuKhachSan);
      } else {
        throw new Error("Failed to fetch bookings");
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi tải dữ liệu đơn đặt phòng",
        severity: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Không xác định";
    try {
      return new Date(dateString).toLocaleDateString("vi-VN");
    } catch {
      return "Không xác định";
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount);
  };

  const handleSave = async () => {
    if (!formData) return;
    const method = formData._id ? "PUT" : "POST";
    const url = formData._id
      ? `${Config.apichukhachsan}/${formData._id}`
      : Config.apichukhachsan;

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (response.ok) {
        fetchHotels();
        setDialogOpen(false);
        setSnackbar({
          open: true,
          message: formData._id
            ? "Cập nhật thành công!"
            : "Thêm khách sạn thành công!",
          severity: "success",
        });
      } else {
        setSnackbar({
          open: true,
          message: "Có lỗi xảy ra!",
          severity: "error",
        });
      }
    } catch (error) {
      console.error("Error saving hotel:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi lưu dữ liệu",
        severity: "error",
      });
    }
  };

  const handleDelete = async (_id: string) => {
    if (!_id) return;
    try {
      const response = await fetch(`${Config.apichukhachsan}/${_id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchHotels();
        setSnackbar({
          open: true,
          message: "Xóa thành công!",
          severity: "success",
        });
      } else {
        setSnackbar({
          open: true,
          message: "Có lỗi xảy ra khi xóa!",
          severity: "error",
        });
      }
    } catch (error) {
      console.error("Error deleting hotel:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi xóa dữ liệu",
        severity: "error",
      });
    }
  };

  return (
    <Box sx={{ p: 3, backgroundColor: "#f9fafb", minHeight: "100vh" }}>
      <Typography variant="h4" align="center" gutterBottom fontWeight={700}>
        Quản lý chủ khách sạn
      </Typography>

      <Box display="flex" justifyContent="flex-end" mb={2}>
        <Button
          variant="contained"
          sx={{ borderRadius: 2, fontWeight: 600 }}
          onClick={() => {
            setFormData({
              email: "",
              matKhau: "",
              hoten: "",
              cccd: "",
              ngaySinh: "",
              sdt: "",
              thoiGianHopDongBatDau: "",
              thoiGianHopDongKetThuc: "",
            });
            setDialogOpen(true);
          }}
        >
          + Thêm chủ khách sạn
        </Button>
      </Box>

      <Paper elevation={3} sx={{ borderRadius: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#1976d2" }}>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Tên
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Email
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  CCCD
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Ngày sinh
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  SĐT
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  HĐ bắt đầu
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  HĐ kết thúc
                </TableCell>
                <TableCell
                  sx={{
                    color: "white",
                    fontWeight: "bold",
                    textAlign: "center",
                  }}
                >
                  Hành động
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {hotels.map((hotel) => (
                <React.Fragment key={hotel._id}>
                  <TableRow hover sx={{ opacity: hotel.isLocked ? 0.5 : 1 }}>
                    <TableCell>
                      {hotel.hoten} {hotel.isLocked ? "(Đã khóa)" : ""}
                    </TableCell>
                    <TableCell>{hotel.email}</TableCell>
                    <TableCell>{hotel.cccd}</TableCell>
                    <TableCell>{formatDate(hotel.ngaySinh)}</TableCell>
                    <TableCell>{hotel.sdt}</TableCell>
                    <TableCell>
                      {formatDate(hotel.thoiGianHopDongBatDau)}
                    </TableCell>
                    <TableCell>
                      {formatDate(hotel.thoiGianHopDongKetThuc)}
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        color="primary"
                        onClick={() => {
                          const formatDate = (date?: string) => {
                            if (!date) return "";
                            return new Date(date).toISOString().split("T")[0];
                          };

                          setFormData({
                            ...hotel,
                            ngaySinh: formatDate(hotel.ngaySinh),
                            thoiGianHopDongBatDau: formatDate(
                              hotel.thoiGianHopDongBatDau
                            ),
                            thoiGianHopDongKetThuc: formatDate(
                              hotel.thoiGianHopDongKetThuc
                            ),
                          });
                          setDialogOpen(true);
                        }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        color="error"
                        onClick={() => handleDelete(hotel._id)}
                      >
                        <Delete />
                      </IconButton>
                      <IconButton
                        color="info"
                        onClick={() =>
                          openBookingsId === hotel._id
                            ? setOpenBookingsId(null)
                            : fetchBookingsByHotelOwner(hotel._id)
                        }
                      >
                        <Visibility />
                      </IconButton>
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell
                      colSpan={8}
                      sx={{ py: 0, backgroundColor: "#f1f5f9" }}
                    >
                      <Collapse in={openBookingsId === hotel._id}>
                        <Box sx={{ p: 2 }}>
                          <Typography
                            variant="h6"
                            fontWeight={600}
                            gutterBottom
                          >
                            Đơn đặt phòng của {hotel.hoten}
                          </Typography>
                          {isLoading ? (
                            <Typography>Đang tải dữ liệu...</Typography>
                          ) : bookings.length > 0 ? (
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Khách hàng</TableCell>
                                  <TableCell>Email</TableCell>
                                  <TableCell>Ngày nhận</TableCell>
                                  <TableCell>Ngày trả</TableCell>
                                  <TableCell>Khách sạn</TableCell>
                                  <TableCell>Phòng</TableCell>
                                  <TableCell>Tổng tiền</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {bookings.map((booking) => (
                                  <TableRow key={booking._id}>
                                    <TableCell>
                                      {booking.userId?.name || "Không xác định"}
                                    </TableCell>
                                    <TableCell>
                                      {booking.userId?.email ||
                                        "Không xác định"}
                                    </TableCell>
                                    <TableCell>
                                      {formatDate(booking.startDate)}
                                    </TableCell>
                                    <TableCell>
                                      {formatDate(booking.endDate)}
                                    </TableCell>
                                    <TableCell>
                                      {booking.hotelId?.tenKS ||
                                        "Không xác định"}
                                    </TableCell>
                                    <TableCell>
                                      {booking.roomId?.tenPhong ||
                                        "Không xác định"}
                                    </TableCell>
                                    <TableCell>
                                      {booking.totalPrice
                                        ? `${formatCurrency(
                                            booking.totalPrice
                                          )} VND`
                                        : "Chưa xác định"}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <Typography>Không có đơn đặt phòng nào.</Typography>
                          )}
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog
        open={isDialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle textAlign="center" fontWeight={600}>
          {formData?._id ? "Cập nhật chủ khách sạn" : "Thêm chủ khách sạn"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 2 }}>
          <TextField
            label="Email"
            value={formData?.email || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev!, email: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="Mật khẩu"
            type="password"
            value={formData?.matKhau || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev!, matKhau: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="Họ tên"
            value={formData?.hoten || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev!, hoten: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="CCCD"
            value={formData?.cccd || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev!, cccd: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="Ngày sinh"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={formData?.ngaySinh || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev!, ngaySinh: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="Số điện thoại"
            value={formData?.sdt || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev!, sdt: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="HĐ bắt đầu"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={formData?.thoiGianHopDongBatDau || ""}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev!,
                thoiGianHopDongBatDau: e.target.value,
              }))
            }
            fullWidth
            margin="normal"
          />
          <TextField
            label="HĐ kết thúc"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={formData?.thoiGianHopDongKetThuc || ""}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev!,
                thoiGianHopDongKetThuc: e.target.value,
              }))
            }
            fullWidth
            margin="normal"
          />
        </DialogContent>
        <DialogActions sx={{ justifyContent: "space-between", px: 3, pb: 2 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            variant="outlined"
            color="secondary"
          >
            Hủy
          </Button>
          <Button onClick={handleSave} variant="contained" color="primary">
            {formData?._id ? "Cập nhật" : "Thêm"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default HotelManagement;
