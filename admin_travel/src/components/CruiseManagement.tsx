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
  Chip,
  Avatar,
} from "@mui/material";
import { Delete, Edit, Visibility } from "@mui/icons-material";
import axios from "axios";
interface Yacht {
  _id: string;
  tenDuThuyen: string;
  diemDi: string;
  diemDen: string;
  thoiGianKhoiHanh: string;
  moTa: string;
  trangThai: string;
  hinhAnh: string[];
  gia: number;
  soCabin: number;
  soSao: number;
  tienNghi: string[];
  chuDuThuyenId: string;
  ngayTao: string;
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
  duThuyenId: {
    _id: string;
    tenDuThuyen: string;
  };
  startDate: string;
  endDate: string;
  totalPrice: number;
}

const API_BASE_URL = `${Config.apiURLIMG}`;

interface TienNghiInputProps {
  formData: Partial<Yacht> | null;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Yacht> | null>>;
}

const TienNghiInput: React.FC<TienNghiInputProps> = ({
  formData,
  setFormData,
}) => {
  const [newTienNghi, setNewTienNghi] = useState<string>("");

  const handleAddTienNghi = () => {
    if (newTienNghi.trim() === "") {
      return;
    }
    setFormData((prev: Partial<Yacht> | null) => ({
      ...prev!,
      tienNghi: [...(prev?.tienNghi || []), newTienNghi.trim()],
    }));
    setNewTienNghi("");
  };

  return (
    <Box mt={2}>
      <Typography variant="subtitle1" gutterBottom>
        Tiện nghi
      </Typography>
      <Box display="flex" gap={1} mb={2}>
        <TextField
          label="Thêm tiện nghi"
          value={newTienNghi}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setNewTienNghi(e.target.value)
          }
          fullWidth
          size="small"
        />
        <Button variant="contained" onClick={handleAddTienNghi}>
          Thêm
        </Button>
      </Box>
      <Box display="flex" flexWrap="wrap" gap={1}>
        {formData?.tienNghi?.map((item: string, index: number) => (
          <Chip
            key={index}
            label={item}
            onDelete={() =>
              setFormData((prev: Partial<Yacht> | null) => ({
                ...prev!,
                tienNghi: prev!.tienNghi!.filter(
                  (_: string, i: number) => i !== index
                ),
              }))
            }
          />
        ))}
      </Box>
    </Box>
  );
};

const CruiseManagement: React.FC = () => {
  const [yachts, setYachts] = useState<Yacht[]>([]);
  const [formData, setFormData] = useState<Partial<Yacht> | null>(null);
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
  const [openBookingsId, setOpenBookingsId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchYachts();
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const validateForm = (): boolean => {
    if (!formData) {
      setErrors({ form: "Dữ liệu biểu mẫu không hợp lệ" });
      return false;
    }
    const newErrors: Record<string, string> = {};

    if (!formData.tenDuThuyen)
      newErrors.tenDuThuyen = "Tên du thuyền là bắt buộc";
    if (!formData.diemDi) newErrors.diemDi = "Điểm đi là bắt buộc";
    if (!formData.diemDen) newErrors.diemDen = "Điểm đến là bắt buộc";
    if (!formData.thoiGianKhoiHanh)
      newErrors.thoiGianKhoiHanh = "Thời gian khởi hành là bắt buộc";

    if (formData.soCabin && formData.soCabin < 1)
      newErrors.soCabin = "Số cabin phải lớn hơn 0";
    if (formData.soSao && (formData.soSao < 1 || formData.soSao > 5))
      newErrors.soSao = "Số sao phải từ 1 đến 5";
    if (formData.gia && formData.gia < 0) newErrors.gia = "Giá không được âm";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fetchYachts = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setSnackbar({
          open: true,
          message: "Không tìm thấy token xác thực. Vui lòng đăng nhập.",
          severity: "error",
        });
        return;
      }

      const response = await fetch(Config.apiYachts, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setSnackbar({
            open: true,
            message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
            severity: "error",
          });
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const data: Yacht[] = await response.json();
      setYachts(data);
    } catch (error) {
      console.error("Error fetching yachts:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi tải dữ liệu du thuyền",
        severity: "error",
      });
    }
  }, []);

  const fetchBookingsByYacht = async (yachtId: string) => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setSnackbar({
          open: true,
          message: "Không tìm thấy token xác thực. Vui lòng đăng nhập.",
          severity: "error",
        });
        setIsLoading(false);
        return;
      }

      const url = `${Config.apiURL}/du-thuyen/${yachtId}/bookings`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setSnackbar({
            open: true,
            message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
            severity: "error",
          });
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const data: Booking[] = await response.json();
      setBookings(data);
      setOpenBookingsId(yachtId);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi tải dữ liệu đơn đặt du thuyền",
        severity: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getUserIdFromToken = () => {
    const token = localStorage.getItem("token");
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload.userId || null;
    } catch (error) {
      console.error("Error decoding token:", error);
      return null;
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      if (files.length > 5) {
        setSnackbar({
          open: true,
          message: "Chỉ được chọn tối đa 5 ảnh",
          severity: "error",
        });
        return;
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/jfif",
      ];
      const invalidFiles = files.filter(
        (file) => !allowedTypes.includes(file.type)
      );
      if (invalidFiles.length > 0) {
        setSnackbar({
          open: true,
          message: "Chỉ chấp nhận ảnh JPEG, PNG, GIF hoặc JFIF",
          severity: "error",
        });
        return;
      }

      const oversizedFiles = files.filter(
        (file) => file.size > 5 * 1024 * 1024
      );
      if (oversizedFiles.length > 0) {
        setSnackbar({
          open: true,
          message: "Kích thước ảnh không được vượt quá 5MB",
          severity: "error",
        });
        return;
      }

      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      setSelectedFiles(files);
      const urls = files.map((file) => URL.createObjectURL(file));
      setPreviewUrls(urls);
    }
  };

  const handleRemoveImage = (index: number) => {
    const newFiles = [...selectedFiles];
    newFiles.splice(index, 1);
    setSelectedFiles(newFiles);

    const newUrls = [...previewUrls];
    URL.revokeObjectURL(newUrls[index]);
    newUrls.splice(index, 1);
    setPreviewUrls(newUrls);
  };

  const handleSave = async () => {
    if (!formData || !validateForm()) {
      setSnackbar({
        open: true,
        message: "Vui lòng điền đầy đủ thông tin hợp lệ",
        severity: "error",
      });
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setSnackbar({
          open: true,
          message: "Không tìm thấy token xác thực. Vui lòng đăng nhập.",
          severity: "error",
        });
        return;
      }

      const data = new FormData();

      // Thêm các trường dữ liệu
      data.append("tenDuThuyen", formData.tenDuThuyen || "");
      data.append("diemDi", formData.diemDi || "");
      data.append("diemDen", formData.diemDen || "");
      data.append("thoiGianKhoiHanh", formData.thoiGianKhoiHanh || "");
      data.append("moTa", formData.moTa || "");
      data.append("trangThai", formData.trangThai || "Đang hoạt động");
      data.append("gia", String(formData.gia || 0));
      data.append("soCabin", String(formData.soCabin || 0));
      data.append("soSao", String(formData.soSao || 0));

      // Thêm tiện nghi
      if (formData.tienNghi && formData.tienNghi.length > 0) {
        formData.tienNghi.forEach((item: string) => {
          data.append("tienNghi", item);
        });
      }

      // Thêm ảnh
      selectedFiles.forEach((file) => {
        data.append("hinhAnh", file);
      });

      // ✅ In ra dữ liệu gửi đi
      for (const [key, value] of Array.from(data.entries())) {
        console.log(`${key}:`, value);
      }

      // Gọi API
      const method = formData._id ? "PUT" : "POST";
      const url = formData._id
        ? `${Config.apiYachts}/${formData._id}`
        : Config.apiYachts;

      const response = await axios({
        method,
        url,
        data,
        headers: {
          Authorization: `Bearer ${token}`,
          // Không cần set Content-Type thủ công
        },
      });

      // Xử lý kết quả thành công
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      setSelectedFiles([]);
      setPreviewUrls([]);
      fetchYachts();
      setDialogOpen(false);
      setSnackbar({
        open: true,
        message: formData._id
          ? "Cập nhật thành công!"
          : "Thêm du thuyền thành công!",
        severity: "success",
      });
    } catch (error: any) {
      console.error("❌ Lỗi khi lưu du thuyền:", error);

      let errorMessage = "Lỗi khi lưu dữ liệu";
      if (error.response) {
        errorMessage =
          error.response.data?.message || error.response.statusText;
      } else if (error.request) {
        errorMessage = "Không nhận được phản hồi từ server";
      } else {
        errorMessage = error.message;
      }

      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    }
  };
  const toggleYachtLock = async (_id: string, currentStatus: boolean | undefined) => {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      setSnackbar({ open: true, message: "Không tìm thấy token xác thực. Vui lòng đăng nhập.", severity: "error" });
      return;
    }

    const response = await axios.put(
      `${Config.apiYachts}/${_id}/lock`,
      { isLocked: !currentStatus },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const message = response.data?.message || `Du thuyền đã được ${!currentStatus ? "khóa" : "mở khóa"} thành công.`;

    // ✅ Cập nhật trạng thái trong danh sách `yachts`
    setYachts((prevYachts) =>
      prevYachts.map((yacht) =>
        yacht._id === _id
          ? {
              ...yacht,
              isLocked: !currentStatus,
              trangThai: !currentStatus ? "Ngưng hoạt động" : "Đang hoạt động",
            }
          : yacht
      )
    );

    setSnackbar({ open: true, message, severity: "success" });
  } catch (error: any) {
    console.error("Lỗi khi cập nhật trạng thái khóa:", error);
    setSnackbar({
      open: true,
      message: "Lỗi khi cập nhật trạng thái khóa/mở khóa",
      severity: "error",
    });
  }
};

  const handleDelete = async (_id: string) => {
    if (!_id) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setSnackbar({
          open: true,
          message: "Không tìm thấy token xác thực. Vui lòng đăng nhập.",
          severity: "error",
        });
        return;
      }

      const response = await fetch(`${Config.apiYachts}/${_id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type");
        let errorMessage = "Có lỗi xảy ra khi xóa!";
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          errorMessage =
            errorData.message || `HTTP error! status: ${response.status}`;
        }
        setSnackbar({ open: true, message: errorMessage, severity: "error" });
        return;
      }

      fetchYachts();
      setSnackbar({
        open: true,
        message: "Xóa thành công!",
        severity: "success",
      });
    } catch (error) {
      console.error("Error deleting yacht:", error);
      setSnackbar({
        open: true,
        message: "Lỗi khi xóa dữ liệu",
        severity: "error",
      });
    }
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return "Không xác định";
    try {
      return new Date(dateString).toLocaleDateString("vi-VN");
    } catch {
      return "Không xác định";
    }
  };

  const formatDateTime = (dateString: string): string => {
    if (!dateString) return "Không xác định";
    try {
      return new Date(dateString).toLocaleString("vi-VN");
    } catch {
      return "Không xác định";
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN").format(amount);
  };

  return (
    <Box sx={{ p: 3, backgroundColor: "#f9fafb", minHeight: "100vh" }}>
      <Typography variant="h4" align="center" gutterBottom fontWeight={700}>
        Quản lý du thuyền
      </Typography>

      <Box display="flex" justifyContent="flex-end" mb={2}>
        <Button
          variant="contained"
          sx={{ borderRadius: 2, fontWeight: 600 }}
          onClick={() => {
            setFormData({
              tenDuThuyen: "",
              diemDi: "",
              diemDen: "",
              thoiGianKhoiHanh: "",
              moTa: "",
              trangThai: "Đang hoạt động",
              hinhAnh: [],
              gia: 0,
              soCabin: 0,
              soSao: 0,
              tienNghi: [],
              chuDuThuyenId: getUserIdFromToken() || "",
              ngayTao: new Date().toISOString(),
            });
            setSelectedFiles([]);
            setPreviewUrls([]);
            setErrors({});
            setDialogOpen(true);
          }}
        >
          + Thêm du thuyền
        </Button>
      </Box>

      <Paper elevation={3} sx={{ borderRadius: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#1976d2" }}>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Tên du thuyền
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Điểm đi - Điểm đến
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Khởi hành
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Trạng thái
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Giá
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Số cabin
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  Đánh giá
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
              {yachts.map((yacht) => (
                <React.Fragment key={yacht._id}>
                  <TableRow hover sx={{ opacity: yacht.isLocked ? 0.5 : 1 }}>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        {yacht.hinhAnh?.length > 0 && (
                          <Avatar
                            src={`${API_BASE_URL}${yacht.hinhAnh[0]}`}
                            sx={{ mr: 2, width: 56, height: 56 }}
                            variant="rounded"
                          />
                        )}
                        {yacht.tenDuThuyen} {yacht.isLocked ? "(Đã khóa)" : ""}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {yacht.diemDi} → {yacht.diemDen}
                    </TableCell>
                    <TableCell>
                      {formatDateTime(yacht.thoiGianKhoiHanh)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={yacht.trangThai}
                        color={
                          yacht.trangThai === "Đang hoạt động"
                            ? "success"
                            : yacht.trangThai === "Bảo trì"
                            ? "warning"
                            : "error"
                        }
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{formatCurrency(yacht.gia)} VND</TableCell>
                    <TableCell>{yacht.soCabin}</TableCell>
                    <TableCell>
                      {Array.from({ length: yacht.soSao || 0 }).map((_, i) => (
                        <span key={i}>★</span>
                      ))}
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        color="primary"
                        onClick={() => {
                          setFormData(yacht);
                          setSelectedFiles([]);
                          setPreviewUrls([]);
                          setErrors({});
                          setDialogOpen(true);
                        }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        color={yacht.isLocked ? "warning" : "success"}
                        onClick={() =>
                          toggleYachtLock(yacht._id, yacht.isLocked)
                        }
                      >
                        {yacht.isLocked ? "🔓" : "🔒"}
                      </IconButton>

                      <IconButton
                        color="info"
                        onClick={() =>
                          openBookingsId === yacht._id
                            ? setOpenBookingsId(null)
                            : fetchBookingsByYacht(yacht._id)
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
                      <Collapse in={openBookingsId === yacht._id}>
                        <Box sx={{ p: 2 }}>
                          <Typography
                            variant="h6"
                            fontWeight={600}
                            gutterBottom
                          >
                            Đơn đặt của {yacht.tenDuThuyen}
                          </Typography>
                          {isLoading ? (
                            <Typography>Đang tải dữ liệu...</Typography>
                          ) : bookings.length > 0 ? (
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Khách hàng</TableCell>
                                  <TableCell>Email</TableCell>
                                  <TableCell>SĐT</TableCell>
                                  <TableCell>Ngày đặt</TableCell>
                                  <TableCell>Ngày trả</TableCell>
                                  <TableCell>Du thuyền</TableCell>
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
                                      {booking.userId?.sdt || "Không xác định"}
                                    </TableCell>
                                    <TableCell>
                                      {formatDate(booking.startDate)}
                                    </TableCell>
                                    <TableCell>
                                      {formatDate(booking.endDate)}
                                    </TableCell>
                                    <TableCell>
                                      {booking.duThuyenId?.tenDuThuyen ||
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
                            <Typography>Không có đơn đặt nào.</Typography>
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
        maxWidth="md"
      >
        <DialogTitle textAlign="center" fontWeight={600}>
          {formData?._id ? "Cập nhật du thuyền" : "Thêm du thuyền"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 2 }}>
          <Box display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={2}>
            <TextField
              label="Tên du thuyền"
              value={formData?.tenDuThuyen || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({
                  ...prev,
                  tenDuThuyen: e.target.value,
                }))
              }
              fullWidth
              margin="normal"
              error={!!errors.tenDuThuyen}
              helperText={errors.tenDuThuyen}
              required
            />
            <TextField
              label="Điểm đi"
              value={formData?.diemDi || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, diemDi: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.diemDi}
              helperText={errors.diemDi}
              required
            />
            <TextField
              label="Điểm đến"
              value={formData?.diemDen || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, diemDen: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.diemDen}
              helperText={errors.diemDen}
              required
            />
            <TextField
              label="Thời gian khởi hành"
              type="datetime-local"
              InputLabelProps={{ shrink: true }}
              value={formData?.thoiGianKhoiHanh || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({
                  ...prev,
                  thoiGianKhoiHanh: e.target.value,
                }))
              }
              fullWidth
              margin="normal"
              error={!!errors.thoiGianKhoiHanh}
              helperText={errors.thoiGianKhoiHanh}
              required
            />
            <TextField
              label="Trạng thái"
              select
              SelectProps={{ native: true }}
              value={formData?.trangThai || "Đang hoạt động"}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, trangThai: e.target.value }))
              }
              fullWidth
              margin="normal"
            >
              <option value="Đang hoạt động">Đang hoạt động</option>
              <option value="Bảo trì">Bảo trì</option>
              <option value="Ngưng hoạt động">Ngưng hoạt động</option>
            </TextField>
            <TextField
              label="Giá"
              type="number"
              value={formData?.gia || 0}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({
                  ...prev,
                  gia: Number(e.target.value),
                }))
              }
              fullWidth
              margin="normal"
              error={!!errors.gia}
              helperText={errors.gia}
              inputProps={{ min: 0 }}
            />
            <TextField
              label="Số cabin"
              type="number"
              value={formData?.soCabin || 0}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({
                  ...prev,
                  soCabin: Number(e.target.value),
                }))
              }
              fullWidth
              margin="normal"
              error={!!errors.soCabin}
              helperText={errors.soCabin}
              inputProps={{ min: 1 }}
            />
            <TextField
              label="Số sao"
              type="number"
              inputProps={{ min: 1, max: 5 }}
              value={formData?.soSao || 0}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({
                  ...prev,
                  soSao: Number(e.target.value),
                }))
              }
              fullWidth
              margin="normal"
              error={!!errors.soSao}
              helperText={errors.soSao}
            />
            <TienNghiInput formData={formData} setFormData={setFormData} />
          </Box>

          <Box mt={2}>
            <Typography variant="subtitle1" gutterBottom>
              Hình ảnh
            </Typography>
            <input
              accept="image/jpeg,image/png,image/gif,image/jfif"
              style={{ display: "none" }}
              id="raised-button-file"
              multiple
              type="file"
              onChange={handleFileChange}
            />
            <label htmlFor="raised-button-file">
              <Button variant="contained" component="span" sx={{ mb: 2 }}>
                Chọn ảnh (tối đa 5MB)
              </Button>
            </label>

            {formData?.hinhAnh && formData.hinhAnh.length > 0 && (
              <Box mt={2}>
                <Typography variant="subtitle2">Ảnh hiện có:</Typography>
                <Box display="flex" flexWrap="wrap" gap={2} mt={1}>
                  {formData.hinhAnh.map((url, index) => (
                    <Box key={index} position="relative">
                      <img
                        src={`${API_BASE_URL}${url}`}
                        alt={`Ảnh ${index + 1}`}
                        style={{
                          width: 100,
                          height: 100,
                          objectFit: "cover",
                          borderRadius: 4,
                        }}
                      />
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            {previewUrls.length > 0 && (
              <Box mt={2}>
                <Typography variant="subtitle2">Ảnh mới:</Typography>
                <Box display="flex" flexWrap="wrap" gap={2} mt={1}>
                  {previewUrls.map((url, index) => (
                    <Box key={index} position="relative">
                      <img
                        src={url}
                        alt={`Ảnh mới ${index + 1}`}
                        style={{
                          width: 100,
                          height: 100,
                          objectFit: "cover",
                          borderRadius: 4,
                        }}
                      />
                      <IconButton
                        size="small"
                        style={{
                          position: "absolute",
                          top: 0,
                          right: 0,
                          backgroundColor: "rgba(255,255,255,0.7)",
                        }}
                        onClick={() => handleRemoveImage(index)}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
          </Box>

          <TextField
            label="Mô tả"
            multiline
            rows={4}
            value={formData?.moTa || ""}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev) => ({ ...prev, moTa: e.target.value }))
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

export default CruiseManagement;
