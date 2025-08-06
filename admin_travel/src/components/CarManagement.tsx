import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  TextField,
  Button,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  Box,
  Typography,
  Card,
  CardContent,
  IconButton,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  Alert,
  TablePagination,
  Tooltip,
} from "@mui/material";
import { LockIcon, Pencil, Plus, Trash2, UnlockIcon } from "lucide-react";
import { Config } from "../config";

interface Car {
  _id?: string;
  tenXe: string;
  loaiXe: string;
  hinhAnh: string;
  soChoNgoi: number;
  hanhLy: number;
  giaTheoNgay: number;
  thoiLuongGio: number;
  coTaiXe: boolean;
  diaDiemDon: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  donViVanChuyenId: string;
  isLocked?: boolean;
}

const CarManagement: React.FC = () => {
  const [cars, setCars] = useState<Car[]>([]);
  const [formData, setFormData] = useState<Partial<Car>>({
    tenXe: "",
    loaiXe: "",
    soChoNgoi: 0,
    hanhLy: 0,
    giaTheoNgay: 0,
    thoiLuongGio: 0,
    coTaiXe: false,
    diaDiemDon: "",
    ngayBatDau: "",
    ngayKetThuc: "",
  });
  const [editCarId, setEditCarId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [filterData, setFilterData] = useState({
    location: "",
    pickup: "",
    dropoff: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null); // Lưu URL ảnh hiện tại
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const loaiXeList = ["Sedan", "SUV", "MPV", "Limousine"];
  const diaDiemDonList = ["Hà Nội", "TP.HCM", "Đà Nẵng", "Nha Trang"];
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    carId: string | null;
  }>({
    open: false,
    carId: null,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Fetch cars
  useEffect(() => {
    const fetchCars = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Không tìm thấy token đăng nhập.");
        const response = await axios.get(`${Config.apiCar}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCars(response.data);
      } catch (err: any) {
        setError(err.response?.data?.thongBao || err.message);
      }
    };
    fetchCars();
  }, []);

  // Handle input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSelectChange = (e: SelectChangeEvent<string>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  const handleToggleLock = async (carId: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");

      const response = await axios.patch(
        `${Config.apiCar}/${carId}/lock`,
        { isLocked: !currentStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      setCars((prevCars) =>
        prevCars.map((car) =>
          car._id === carId ? { ...car, isLocked: response.data.isLocked } : car
        )
      );

      setSuccess(!currentStatus ? "Đã khóa xe." : "Đã mở khóa xe.");
    } catch (err: any) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleEdit = (car: Car) => {
    setEditCarId(car._id!);
    setFormData({
      ...car,
      ngayBatDau: car.ngayBatDau.split("T")[0], // Format YYYY-MM-DD
      ngayKetThuc: car.ngayKetThuc.split("T")[0], // Format YYYY-MM-DD
    });
    setCurrentImage(`${Config.apiURLIMG}${car.hinhAnh}`); // Lưu URL ảnh hiện tại
    setImageFile(null); // Reset file input
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== undefined && value !== null && key !== "donViVanChuyenId") {
        data.append(key, value.toString());
      }
    });
    if (imageFile) {
      data.append("hinhAnh", imageFile);
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      if (editCarId) {
        const response = await axios.put(
          `${Config.apiCar}/${editCarId}`,
          data,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        setCars(
          cars.map((car) => (car._id === editCarId ? response.data.xe : car))
        );
        setSuccess("Cập nhật xe thành công.");
        setEditCarId(null);
        setCurrentImage(null);
      } else {
        const response = await axios.post(`${Config.apiCar}`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        setCars([...cars, response.data.xe]);
        setSuccess("Thêm xe thành công.");
      }
      setFormData({
        tenXe: "",
        loaiXe: "",
        soChoNgoi: 0,
        hanhLy: 0,
        giaTheoNgay: 0,
        thoiLuongGio: 0,
        coTaiXe: false,
        diaDiemDon: "",
        ngayBatDau: "",
        ngayKetThuc: "",
      });
      setImageFile(null);
      setShowForm(false);
    } catch (err: any) {
      setError(err.response?.data?.thongBao || err.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      await axios.delete(`${Config.apiCar}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCars(cars.filter((car) => car._id !== id));
      setSuccess("Xóa xe thành công.");
    } catch (err: any) {
      setError(err.response?.data?.thongBao || err.message);
    }
  };

  const handleFilterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      const response = await axios.get(`${Config.apiCar}/available`, {
        params: filterData,
        headers: { Authorization: `Bearer ${token}` },
      });
      setCars(response.data);
      setSuccess("Lọc xe thành công.");
      setPage(0);
    } catch (err: any) {
      setError(err.response?.data?.thongBao || err.message);
    }
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box sx={{ maxWidth: "1200px", mx: "auto", p: 4, bgcolor: "#f5f5f5" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 4,
        }}
      >
        <Typography variant="h4" fontWeight="bold" color="primary.main">
          Quản Lý Xe
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus size={20} />}
          onClick={() => {
            setShowForm(true);
            setEditCarId(null);
            setFormData({
              tenXe: "",
              loaiXe: "",
              soChoNgoi: 0,
              hanhLy: 0,
              giaTheoNgay: 0,
              thoiLuongGio: 0,
              coTaiXe: false,
              diaDiemDon: "",
              ngayBatDau: "",
              ngayKetThuc: "",
            });
            setImageFile(null);
            setCurrentImage(null);
          }}
          sx={{ borderRadius: 2, px: 4, py: 1.5, fontWeight: "medium" }}
        >
          Thêm Xe Mới
        </Button>
      </Box>

      {/* Add/Edit Car Form */}
      <Collapse in={showForm} timeout={300}>
        <Card
          sx={{
            mb: 4,
            p: 3,
            borderRadius: 3,
            boxShadow: 3,
            bgcolor: "background.paper",
          }}
        >
          <CardContent>
            <Typography
              variant="h6"
              fontWeight="medium"
              gutterBottom
              color="text.primary"
            >
              {editCarId ? "Cập Nhật Xe" : "Thêm Xe Mới"}
            </Typography>
            <form onSubmit={handleSubmit} encType="multipart/form-data">
              <Box
                sx={{
                  display: "grid",
                  gap: 2.5,
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                }}
              >
                <TextField
                  label="Tên xe"
                  name="tenXe"
                  value={formData.tenXe || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Loại xe</InputLabel>
                  <Select
                    name="loaiXe"
                    value={formData.loaiXe || ""}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {loaiXeList.map((loai) => (
                      <MenuItem key={loai} value={loai}>
                        {loai}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Số chỗ ngồi"
                  name="soChoNgoi"
                  type="number"
                  value={formData.soChoNgoi || 0}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Hành lý"
                  name="hanhLy"
                  type="number"
                  value={formData.hanhLy || 0}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Giá theo ngày (VNĐ)"
                  name="giaTheoNgay"
                  type="number"
                  value={formData.giaTheoNgay || 0}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Thời lượng giờ"
                  name="thoiLuongGio"
                  type="number"
                  value={formData.thoiLuongGio || 0}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Địa điểm đón</InputLabel>
                  <Select
                    name="diaDiemDon"
                    value={formData.diaDiemDon || ""}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {diaDiemDonList.map((diaDiem) => (
                      <MenuItem key={diaDiem} value={diaDiem}>
                        {diaDiem}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Ngày bắt đầu"
                  name="ngayBatDau"
                  type="date"
                  value={formData.ngayBatDau || ""}
                  onChange={handleInputChange}
                  InputLabelProps={{ shrink: true }}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Ngày kết thúc"
                  name="ngayKetThuc"
                  type="date"
                  value={formData.ngayKetThuc || ""}
                  onChange={handleInputChange}
                  InputLabelProps={{ shrink: true }}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Checkbox
                    name="coTaiXe"
                    checked={formData.coTaiXe || false}
                    onChange={handleInputChange}
                    sx={{ color: "primary.main" }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    Có tài xế
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {currentImage && (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Ảnh hiện tại:
                      </Typography>
                      <img
                        src={currentImage}
                        alt="Current Car"
                        style={{
                          width: "100px",
                          height: "100px",
                          objectFit: "contain",
                          border: "1px solid #e0e0e0",
                          borderRadius: "4px",
                        }}
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder-car.png";
                        }}
                      />
                    </Box>
                  )}
                  <TextField
                    type="file"
                    name="hinhAnh"
                    onChange={handleImageChange}
                    inputProps={{
                      accept: "image/jpeg,image/png,image/gif,image/jfif",
                    }}
                    required={!editCarId} // Không bắt buộc khi chỉnh sửa
                    fullWidth
                    variant="outlined"
                    size="small"
                    sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                  />
                </Box>
              </Box>
              <Box
                sx={{
                  mt: 3,
                  display: "flex",
                  gap: 2,
                  justifyContent: "flex-end",
                }}
              >
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  startIcon={
                    editCarId ? <Pencil size={18} /> : <Plus size={18} />
                  }
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  {editCarId ? "Cập Nhật" : "Thêm Xe"}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setEditCarId(null);
                    setFormData({
                      tenXe: "",
                      loaiXe: "",
                      soChoNgoi: 0,
                      hanhLy: 0,
                      giaTheoNgay: 0,
                      thoiLuongGio: 0,
                      coTaiXe: false,
                      diaDiemDon: "",
                      ngayBatDau: "",
                      ngayKetThuc: "",
                    });
                    setImageFile(null);
                    setCurrentImage(null);
                    setShowForm(false);
                  }}
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  Hủy
                </Button>
              </Box>
            </form>
          </CardContent>
        </Card>
      </Collapse>

      {/* Filter Form */}
      <Card
        sx={{
          mb: 4,
          p: 3,
          borderRadius: 3,
          boxShadow: 3,
          bgcolor: "background.paper",
        }}
      >
        <CardContent>
          <Typography
            variant="h6"
            fontWeight="medium"
            gutterBottom
            color="text.primary"
          >
            Lọc Xe Có Sẵn
          </Typography>
          <form onSubmit={handleFilterSubmit}>
            <Box
              sx={{
                display: "grid",
                gap: 2.5,
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
              }}
            >
              <FormControl fullWidth variant="outlined" size="small">
                <InputLabel>Địa điểm đón</InputLabel>
                <Select
                  name="location"
                  value={filterData.location}
                  onChange={(e) =>
                    setFilterData({ ...filterData, location: e.target.value })
                  }
                  required
                  sx={{ borderRadius: 2 }}
                >
                  {diaDiemDonList.map((diaDiem) => (
                    <MenuItem key={diaDiem} value={diaDiem}>
                      {diaDiem}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Ngày giờ đón"
                name="pickup"
                type="datetime-local"
                value={filterData.pickup}
                onChange={(e) =>
                  setFilterData({ ...filterData, pickup: e.target.value })
                }
                InputLabelProps={{ shrink: true }}
                required
                fullWidth
                variant="outlined"
                size="small"
                sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
              />
              <TextField
                label="Ngày giờ trả"
                name="dropoff"
                type="datetime-local"
                value={filterData.dropoff}
                onChange={(e) =>
                  setFilterData({ ...filterData, dropoff: e.target.value })
                }
                InputLabelProps={{ shrink: true }}
                required
                fullWidth
                variant="outlined"
                size="small"
                sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
              />
            </Box>
            <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
              <Button
                type="submit"
                variant="contained"
                color="success"
                startIcon={<Plus size={18} />}
                sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
              >
                Lọc Xe
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      {/* Error and Success Messages */}
      <Snackbar
        open={!!error}
        autoHideDuration={3000}
        onClose={() => setError("")}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity="error"
          sx={{ borderRadius: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      </Snackbar>
      <Snackbar
        open={!!success}
        autoHideDuration={3000}
        onClose={() => setSuccess("")}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity="success"
          sx={{ borderRadius: 2 }}
          onClose={() => setSuccess("")}
        >
          {success}
        </Alert>
      </Snackbar>

      {/* Car Table */}
      <Card
        sx={{
          borderRadius: 3,
          boxShadow: 3,
          overflowX: "auto",
          bgcolor: "background.paper",
        }}
      >
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 1100 }}>
            <TableHead sx={{ bgcolor: "primary.dark" }}>
              <TableRow>
                {[
                  "Hình ảnh",
                  "Tên xe",
                  "Loại xe",
                  "Số chỗ",
                  "Hành lý",
                  "Giá/ngày",
                  "Thời lượng",
                  "Tài xế",
                  "Địa điểm đón",
                  "Ngày bắt đầu",
                  "Ngày kết thúc",
                  "Hành động",
                ].map((header) => (
                  <TableCell
                    key={header}
                    sx={{
                      fontWeight: "bold",
                      color: "white",
                      py: 1.5,
                      textAlign:
                        header === "Hình ảnh" || header === "Hành động"
                          ? "center"
                          : "left",
                      fontSize: "0.9rem",
                    }}
                  >
                    {header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {cars
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((car) => (
                  <TableRow
                    key={car._id}
                    sx={{
                      "&:hover": { bgcolor: "grey.100" },
                      opacity: car.isLocked ? 0.5 : 1,
                      transition: "all 0.2s",
                    }}
                  >
                    <TableCell sx={{ textAlign: "center", py: 1.5 }}>
                      <img
                        src={`${Config.apiURLIMG}${car.hinhAnh}`}
                        alt={car.tenXe}
                        className="w-32 h-36 object-contain rounded-lg"
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder-car.png";
                        }}
                        style={{ border: "1px solid #e0e0e0" }}
                      />
                    </TableCell>
                    <TableCell
                      sx={{ fontWeight: "medium", fontSize: "0.9rem" }}
                    >
                      {car.tenXe}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {car.loaiXe}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {car.soChoNgoi}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {car.hanhLy}
                    </TableCell>
                    <TableCell
                      sx={{
                        color: "success.main",
                        fontWeight: "medium",
                        fontSize: "0.9rem",
                      }}
                    >
                      {car.giaTheoNgay.toLocaleString("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      })}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {car.thoiLuongGio} giờ
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      <Box
                        sx={{
                          bgcolor: car.coTaiXe
                            ? "success.light"
                            : "error.light",
                          color: "white",
                          borderRadius: 1,
                          px: 1.5,
                          py: 0.5,
                          fontSize: "0.85rem",
                          display: "inline-block",
                        }}
                      >
                        {car.coTaiXe ? "Có" : "Không"}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {car.diaDiemDon}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {new Date(car.ngayBatDau).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {new Date(car.ngayKetThuc).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      <Box
                        sx={{
                          display: "flex",
                          gap: 1,
                          justifyContent: "center",
                        }}
                      >
                        <Tooltip title="Sửa xe">
                          <IconButton
                            color="primary"
                            onClick={() => handleEdit(car)}
                            size="small"
                            sx={{
                              bgcolor: "primary.light",
                              "&:hover": { bgcolor: "primary.main" },
                              borderRadius: 1,
                            }}
                          >
                            <Pencil size={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip
                          title={car.isLocked ? "Mở khóa xe" : "Khóa xe"}
                        >
                          <IconButton
                            color={car.isLocked ? "success" : "warning"}
                            onClick={() =>
                              handleToggleLock(car._id!, car.isLocked || false)
                            }
                            size="small"
                            sx={{
                              bgcolor: car.isLocked
                                ? "success.light"
                                : "warning.light",
                              "&:hover": {
                                bgcolor: car.isLocked
                                  ? "success.main"
                                  : "warning.main",
                              },
                              borderRadius: 1,
                            }}
                          >
                            {car.isLocked ? (
                              <UnlockIcon fontSize="small" />
                            ) : (
                              <LockIcon fontSize="small" />
                            )}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={cars.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Số dòng mỗi trang:"
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} / ${count}`
          }
          sx={{ bgcolor: "background.paper", borderTop: "1px solid #e0e0e0" }}
        />
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, carId: null })}
        PaperProps={{ sx: { borderRadius: 2, p: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold", color: "text.primary" }}>
          Xác nhận xóa
        </DialogTitle>
        <DialogContent sx={{ marginTop: "10px" }}>
          <DialogContentText sx={{ color: "text.secondary" }}>
            Bạn có chắc chắn muốn xóa xe này? Hành động này không thể hoàn tác.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteConfirm({ open: false, carId: null })}
            color="inherit"
            sx={{ borderRadius: 2, px: 3 }}
          >
            Hủy
          </Button>
          <Button
            onClick={() => {
              if (deleteConfirm.carId) {
                handleDelete(deleteConfirm.carId);
                setDeleteConfirm({ open: false, carId: null });
              }
            }}
            color="error"
            variant="contained"
            sx={{ borderRadius: 2, px: 3 }}
          >
            Xóa
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CarManagement;
