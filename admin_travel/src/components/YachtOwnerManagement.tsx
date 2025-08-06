
import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Chip,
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
  TableContainer,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Checkbox,
  FormControlLabel,
  Collapse,
} from "@mui/material";
import { Delete, Edit, Visibility } from "@mui/icons-material";
import { Config } from "../config";

interface ChuDuThuyen {
  _id: string;
  name: string;
  email: string;
  phoneNumber: string;
  address: string;
  role: "admin" | "yachtOwner";
  thoiGianHopDongBatDau?: string;
  thoiGianHopDongKetThuc?: string;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  _id: string;
  userId: {
    _id: string;
    email: string;
    name?: string;
    phoneNumber?: string;
  };
  cabinId: {
    _id: string;
    name: string;
    yachtId: {
      _id: string;
      tenDuThuyen: string;
    };
  };
  startDate: string;
  endDate: string;
  totalPrice: number;
}

const YachtOwnerManagement: React.FC = () => {
  const [owners, setOwners] = useState<ChuDuThuyen[]>([]);
  const [formData, setFormData] = useState<Partial<ChuDuThuyen> & { matKhau?: string } | null>(null);
  const [isDialogOpen, setDialogOpen] = useState<boolean>(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({
    open: false,
    message: "",
    severity: "success",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [openBookingsId, setOpenBookingsId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    console.log("Component mounted, fetching yacht owners...");
    fetchOwners();
  }, []);

  const validateForm = (): boolean => {
    if (!formData) {
      setErrors({ form: "Dữ liệu biểu mẫu không hợp lệ" });
      return false;
    }
    const newErrors: Record<string, string> = {};

    if (!formData.name?.trim()) newErrors.name = "Tên là bắt buộc";
    if (!formData.email?.trim()) {
      newErrors.email = "Email là bắt buộc";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Email không hợp lệ";
    }
    if (!formData.phoneNumber?.trim()) {
      newErrors.phoneNumber = "Số điện thoại là bắt buộc";
    } else if (!/^\+?\d{9,15}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = "Số điện thoại không hợp lệ";
    }
    if (!formData.address?.trim()) newErrors.address = "Địa chỉ là bắt buộc";
    if (!formData._id && (!formData?.matKhau || formData?.matKhau?.length < 6)) {
      newErrors.matKhau = "Mật khẩu phải có ít nhất 6 ký tự";
    }
    if (!formData.role) newErrors.role = "Vai trò là bắt buộc";
    if (formData.thoiGianHopDongBatDau && isNaN(Date.parse(formData.thoiGianHopDongBatDau))) {
      newErrors.thoiGianHopDongBatDau = "Ngày bắt đầu không hợp lệ";
    }
    if (formData.thoiGianHopDongKetThuc && isNaN(Date.parse(formData.thoiGianHopDongKetThuc))) {
      newErrors.thoiGianHopDongKetThuc = "Ngày kết thúc không hợp lệ";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fetchOwners = useCallback(async () => {
    try {
      console.log("Fetching yacht owners from:", `${Config.apiChuDuThuyen}`);
      const response = await fetch(`${Config.apiChuDuThuyen}`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data: ChuDuThuyen[] = await response.json();
      console.log("Fetched yacht owners data:", data);
      setOwners(data);
    } catch (error) {
      console.error("Error fetching yacht owners:", error);
      setSnackbar({ open: true, message: "Lỗi khi tải dữ liệu chủ sở hữu", severity: "error" });
    }
  }, []);

  const fetchBookingsByYachtOwner = async (idChuDuThuyen: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`${Config.apiChuDuThuyen}/${idChuDuThuyen}/bookings`);
      if (response.ok) {
        const data: Booking[] = await response.json();
        setBookings(data);
        setOpenBookingsId(idChuDuThuyen);
      } else {
        throw new Error("Failed to fetch bookings");
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
      setSnackbar({ open: true, message: "Lỗi khi tải dữ liệu đơn đặt phòng", severity: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData || !validateForm()) {
      setSnackbar({
        open: true,
        message: "Vui lòng cung cấp đầy đủ thông tin hợp lệ",
        severity: "error",
      });
      return;
    }

    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        address: formData.address,
        role: formData.role || "yachtOwner",
        thoiGianHopDongBatDau: formData.thoiGianHopDongBatDau || undefined,
        thoiGianHopDongKetThuc: formData.thoiGianHopDongKetThuc || undefined,
        isLocked: formData.isLocked || false,
        ...(formData._id ? {} : { matKhau: formData.matKhau }),
      };

      console.log("Sending payload:", payload);

      const method = formData._id ? "PUT" : "POST";
      const url = formData._id ? `${Config.apiChuDuThuyen}/${formData._id}` : `${Config.apiChuDuThuyen}`;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = "Có lỗi xảy ra!";
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || `HTTP error! status: ${response.status}`;
          console.log("Server error details:", errorData);
        } catch (err) {
          console.error("Error parsing response:", err);
        }
        setSnackbar({ open: true, message: errorMessage, severity: "error" });
        return;
      }

      await response.json();
      fetchOwners();
      setDialogOpen(false);
      setSnackbar({
        open: true,
        message: formData._id ? "Cập nhật thành công!" : "Thêm chủ sở hữu thành công!",
        severity: "success",
      });
    } catch (error) {
      console.error("Error saving yacht owner:", error);
      setSnackbar({ open: true, message: "Lỗi khi lưu dữ liệu", severity: "error" });
    }
  };

  const handleDelete = async (_id: string) => {
    if (!_id) return;

    try {
      const response = await fetch(`${Config.apiChuDuThuyen}/${_id}`, { method: "PATCH" });
      if (!response.ok) {
        let errorMessage = "Có lỗi xảy ra khi xóa!";
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          errorMessage = errorData.message || `HTTP error! status: ${response.status}`;
        }
        setSnackbar({ open: true, message: errorMessage, severity: "error" });
        return;
      }

      fetchOwners();
      setSnackbar({ open: true, message: "Xóa thành công!", severity: "success" });
    } catch (error) {
      console.error("Error deleting yacht owner:", error);
      setSnackbar({ open: true, message: "Lỗi khi xóa dữ liệu", severity: "error" });
    }
  };

  const formatDateTime = (dateString?: string): string => {
    if (!dateString) return "Không xác định";
    try {
      return new Date(dateString).toLocaleDateString("vi-VN");
    } catch {
      return "Không xác định";
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN").format(amount) + " VND";
  };

  return (
    <Box sx={{ p: 3, backgroundColor: "#f9fafb", minHeight: "100vh" }}>
      <Typography variant="h4" color="primary" align="center" gutterBottom fontWeight={600}>
        Quản lý chủ sở hữu du thuyền
      </Typography>

      <Box display="flex" justifyContent="flex-end" mb={2}>
        <Button
          variant="contained"
          color="primary"
          sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: 600 }}
          onClick={() => {
            setFormData({
              name: "",
              email: "",
              phoneNumber: "",
              address: "",
              matKhau: "",
              role: "yachtOwner",
              thoiGianHopDongBatDau: "",
              thoiGianHopDongKetThuc: "",
              isLocked: false,
            });
            setErrors({});
            setDialogOpen(true);
          }}
        >
          + Thêm chủ sở hữu
        </Button>
      </Box>

      <Paper elevation={3} sx={{ borderRadius: 3, overflow: "hidden" }}>
        <TableContainer>
          <Table>
            <TableHead>
  <TableRow sx={{ backgroundColor: "#1976d2" }}>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>Tên</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>Email</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>Số điện thoại</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>Địa chỉ</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>HĐ bắt đầu</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>HĐ kết thúc</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold" }}>Trạng thái khóa</TableCell>
    <TableCell sx={{ color: "white", fontWeight: "bold", textAlign: "center" }}>
      Hành động
    </TableCell>
  </TableRow>
</TableHead>

            <TableBody>
  {owners.map((owner) => (
    <React.Fragment key={owner._id}>
      <TableRow
        hover
        sx={{
          opacity: owner.isLocked ? 0.5 : 1,
          transition: "opacity 0.3s",
          "&:hover": {
            opacity: owner.isLocked ? 0.7 : 0.9,
          },
        }}
      >
        <TableCell>
          <Typography fontWeight={500}>
            {owner.name}
            {owner.isLocked && (
              <Chip
                label="Đã khóa"
                color="error"
                size="small"
                sx={{ ml: 1, verticalAlign: "middle" }}
              />
            )}
          </Typography>
        </TableCell>
        <TableCell>{owner.email}</TableCell>
        <TableCell>{owner.phoneNumber}</TableCell>
        <TableCell>{owner.address}</TableCell>
        <TableCell>{formatDateTime(owner.thoiGianHopDongBatDau)}</TableCell>
        <TableCell>{formatDateTime(owner.thoiGianHopDongKetThuc)}</TableCell>
        <TableCell>
          <Chip
            label={owner.isLocked ? "Khóa" : "Mở"}
            color={owner.isLocked ? "error" : "success"}
            size="small"
          />
        </TableCell>
        <TableCell align="center">
          <IconButton
            color="primary"
            onClick={() => {
  const toDateInputValue = (date?: string) =>
    date ? new Date(date).toISOString().split("T")[0] : "";

  setFormData({
    ...owner,
    matKhau: "",
    thoiGianHopDongBatDau: toDateInputValue(owner.thoiGianHopDongBatDau),
    thoiGianHopDongKetThuc: toDateInputValue(owner.thoiGianHopDongKetThuc),
  });
  setErrors({});
  setDialogOpen(true);
}}

          >
            <Edit />
          </IconButton>
          <IconButton color="error" onClick={() => handleDelete(owner._id)}>
            <Delete />
          </IconButton>
          <IconButton
            color="info"
            onClick={() =>
              openBookingsId === owner._id
                ? setOpenBookingsId(null)
                : fetchBookingsByYachtOwner(owner._id)
            }
          >
            <Visibility />
          </IconButton>
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell colSpan={8} sx={{ py: 0, backgroundColor: "#f1f5f9" }}>
          <Collapse in={openBookingsId === owner._id}>
            <Box sx={{ p: 2 }}>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Đơn đặt phòng của {owner.name}
              </Typography>
              {isLoading ? (
                <Typography>Đang tải dữ liệu...</Typography>
              ) : bookings.length > 0 ? (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Khách hàng</TableCell>
                      <TableCell>Email</TableCell>
                      
                      <TableCell>Du thuyền</TableCell>
                      <TableCell>Tổng tiền</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {bookings.map((booking) => (
                      <TableRow key={booking._id}>
                        <TableCell>{booking.userId?.name || "Không xác định"}</TableCell>
                        <TableCell>{booking.userId?.email || "Không xác định"}</TableCell>
                      
                        <TableCell>
  {booking.cabinId?.yachtId?.tenDuThuyen || "Không xác định"}
</TableCell>

                        <TableCell>
                          {booking.totalPrice
                            ? formatCurrency(booking.totalPrice)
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

      <Dialog open={isDialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle textAlign="center" fontWeight={600}>
          {formData?._id ? "Cập nhật chủ sở hữu" : "Thêm chủ sở hữu"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 2 }}>
          <Box display="flex" flexDirection="column" gap={2}>
            <TextField
              label="Tên"
              value={formData?.name || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.name}
              helperText={errors.name}
              required
            />
            <TextField
              label="Email"
              type="email"
              value={formData?.email || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, email: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.email}
              helperText={errors.email}
              required
            />
            <TextField
              label="Số điện thoại"
              value={formData?.phoneNumber || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, phoneNumber: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.phoneNumber}
              helperText={errors.phoneNumber}
              required
            />
            <TextField
              label="Địa chỉ"
              value={formData?.address || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, address: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.address}
              helperText={errors.address}
              required
            />
            <TextField
              label="HĐ bắt đầu"
              type="date"
              value={formData?.thoiGianHopDongBatDau || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, thoiGianHopDongBatDau: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.thoiGianHopDongBatDau}
              helperText={errors.thoiGianHopDongBatDau}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="HĐ kết thúc"
              type="date"
              value={formData?.thoiGianHopDongKetThuc || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, thoiGianHopDongKetThuc: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.thoiGianHopDongKetThuc}
              helperText={errors.thoiGianHopDongKetThuc}
              InputLabelProps={{ shrink: true }}
            />
            {!formData?._id && (
              <TextField
                label="Mật khẩu"
                type="password"
                value={formData?.matKhau || ""}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev) => ({ ...prev, matKhau: e.target.value }))
                }
                fullWidth
                margin="normal"
                error={!!errors.matKhau}
                helperText={errors.matKhau}
                required
              />
            )}
    
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData?.isLocked || false}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, isLocked: e.target.checked }))
                  }
                />
              }
              label="Khóa tài khoản"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "space-between", px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)} variant="outlined" color="secondary">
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

export default YachtOwnerManagement;
