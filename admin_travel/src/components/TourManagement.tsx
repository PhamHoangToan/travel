import React, { useEffect, useState } from "react";
import {
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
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
import { Pencil, Plus } from "lucide-react";
import { Config } from "../config";
import axios, { AxiosError } from "axios";

interface Tour {
  _id?: string;
  tourName: string;
  description: string;
  image: string;
  price: number;
  duration: number;
  startDate: string;
  endDate?: string;
  departureLocation: string;
  availableSlots: number;
  transportCompanyId: string;
  scheduleId?: string;
  destinationIds: string[];
  guideName?: string;
  status: "Available" | "Full" | "Cancelled";
  isLocked?: boolean;
}

interface Schedule {
  _id: string;
  title: string;
}

interface Destination {
  _id: string;
  tenDiaDiem: string;
}

const TourManagement: React.FC = () => {
  const [tours, setTours] = useState<Tour[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [formData, setFormData] = useState<Partial<Tour>>({
    tourName: "",
    description: "",
    price: 0,
    duration: 0,
    startDate: "",
    endDate: "",
    departureLocation: "",
    availableSlots: 0,
    destinationIds: [],
    guideName: "",
    status: "Available",
    scheduleId: "",
  });
  const [editTourId, setEditTourId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [filterData, setFilterData] = useState({
    location: "",
    startDate: "",
    endDate: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const departureLocationList = ["Hà Nội", "TP.HCM", "Đà Nẵng", "Nha Trang"];
  const statusList = ["Available", "Full", "Cancelled"];
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Fetch tours, schedules, and destinations
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Không tìm thấy token đăng nhập.");

        // Fetch tours
        const tourResponse = await axios.get(`${Config.apiTour}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTours(tourResponse.data);

        // Fetch schedules
        try {
          const scheduleResponse = await axios.get(`${Config.apiItinerarys}`);
          setSchedules(scheduleResponse.data);
        } catch (err: unknown) {
          const error = err as AxiosError;
          console.error("Lỗi khi lấy lịch trình:", error.message);
        }

        // Fetch destinations
        try {
          const destinationResponse = await axios.get(`${Config.apiDestination}`);
          setDestinations(destinationResponse.data);
        } catch (err: unknown) {
          const error = err as any;
          console.error("Lỗi khi lấy địa điểm du lịch:", error.message);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || err.message);
      }
    };
    fetchData();
  }, []);

  // Handle input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: SelectChangeEvent<string | string[]>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const imageURL = URL.createObjectURL(file);
      setCurrentImage(imageURL);
    }
  };

  const handleEdit = (tour: Tour) => {
    setEditTourId(tour._id!);
    setFormData({
      ...tour,
      startDate: tour.startDate?.split("T")[0] || "",
      endDate: tour.endDate ? tour.endDate.split("T")[0] : "",
    });
    if (tour.image) {
      setCurrentImage(`${Config.apiURLIMG}${tour.image}`);
    } else {
      setCurrentImage(null);
    }
    setImageFile(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Basic form validation
    if (!formData.tourName || formData.tourName.trim() === "") {
      setError("Tên tour không được để trống.");
      return;
    }
    if (!formData.description || formData.description.trim() === "") {
      setError("Mô tả không được để trống.");
      return;
    }
    if (formData.price === undefined || formData.price <= 0) {
      setError("Giá phải lớn hơn 0.");
      return;
    }
    if (formData.duration === undefined || formData.duration <= 0) {
      setError("Thời gian phải lớn hơn 0.");
      return;
    }
    if (formData.availableSlots === undefined || formData.availableSlots < 0) {
      setError("Số chỗ còn lại không được âm.");
      return;
    }
    if (!formData.startDate) {
      setError("Ngày bắt đầu là bắt buộc.");
      return;
    }
    if (!formData.departureLocation) {
      setError("Địa điểm khởi hành là bắt buộc.");
      return;
    }
    if (formData.destinationIds?.length === 0) {
      setError("Phải chọn ít nhất một điểm đến.");
      return;
    }

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (
        value !== undefined &&
        value !== null &&
        key !== "transportCompanyId"
      ) {
        if (key === "destinationIds" && Array.isArray(value)) {
          value.forEach((id) => data.append("destinationIds[]", id));
        } else {
          data.append(key, value.toString());
        }
      }
    });
    if (imageFile) {
      data.append("image", imageFile);
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      if (editTourId) {
        const response = await axios.put(
          `${Config.apiTour}/${editTourId}`,
          data,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        const updatedTour = response.data.tour;
        
        // Ensure isLocked is included in the response
        setTours(
          tours.map((tour) =>
            tour._id === editTourId ? { ...updatedTour, isLocked: tour.isLocked } : tour
          )
        );
        setSuccess("Cập nhật tour thành công.");
        setEditTourId(null);
        setCurrentImage(null);
      } else {
        const response = await axios.post(`${Config.apiTour}`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        setTours([...tours, response.data.tour]);
        setSuccess("Thêm tour thành công.");
      }
      setFormData({
        tourName: "",
        description: "",
        price: 0,
        duration: 0,
        startDate: "",
        endDate: "",
        departureLocation: "",
        availableSlots: 0,
        destinationIds: [],
        guideName: "",
        status: "Available",
        scheduleId: "",
      });
      setImageFile(null);
      setShowForm(false);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const toggleTourLock = async (id: string, currentStatus: boolean | undefined) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Không tìm thấy token xác thực. Vui lòng đăng nhập.");
        return;
      }

      const response = await axios.put(
        `${Config.apiTour}/${id}/lock`,
        { isLocked: !currentStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const message = response.data?.message || `Tour đã được ${!currentStatus ? "khóa" : "mở khóa"} thành công.`;

      // Update the tour list with the new lock status and corresponding status
      setTours((prevTours) =>
        prevTours.map((tour) =>
          tour._id === id
            ? {
                ...tour,
                isLocked: !currentStatus,
                status: !currentStatus ? "Cancelled" : "Available",
              }
            : tour
        )
      );

      setSuccess(message);
    } catch (error: any) {
      console.error("Lỗi khi cập nhật trạng thái khóa:", error);
      setError("Lỗi khi cập nhật trạng thái khóa/mở khóa");
    }
  };

  const handleFilterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      const response = await axios.get(`${Config.apiTour}/available`, {
        params: filterData,
        headers: { Authorization: `Bearer ${token}` },
      });
      setTours(response.data);
      setSuccess("Lọc tour thành công.");
      setPage(0);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message);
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
          Quản Lý Tour
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus size={20} />}
          onClick={() => {
            setShowForm(true);
            setEditTourId(null);
            setFormData({
              tourName: "",
              description: "",
              price: 0,
              duration: 0,
              startDate: "",
              endDate: "",
              departureLocation: "",
              availableSlots: 0,
              destinationIds: [],
              guideName: "",
              status: "Available",
              scheduleId: "",
            });
            setImageFile(null);
            setCurrentImage(null);
          }}
          sx={{ borderRadius: 2, px: 4, py: 1.5, fontWeight: "medium" }}
        >
          Thêm Tour Mới
        </Button>
      </Box>

      {/* Add/Edit Tour Form */}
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
              {editTourId ? "Cập Nhật Tour" : "Thêm Tour Mới"}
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
                  label="Tên tour"
                  name="tourName"
                  value={formData.tourName || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Mô tả"
                  name="description"
                  value={formData.description || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  multiline
                  rows={3}
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Giá (VNĐ)"
                  name="price"
                  type="number"
                  value={formData.price || 0}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 0 }}
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Thời gian (ngày)"
                  name="duration"
                  type="number"
                  value={formData.duration || 0}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 0 }}
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Ngày bắt đầu"
                  name="startDate"
                  type="date"
                  value={formData.startDate || ""}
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
                  name="endDate"
                  type="date"
                  value={formData.endDate || ""}
                  onChange={handleInputChange}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Địa điểm khởi hành</InputLabel>
                  <Select
                    name="departureLocation"
                    value={formData.departureLocation || ""}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {departureLocationList.map((location) => (
                      <MenuItem key={location} value={location}>
                        {location}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Số chỗ còn lại"
                  name="availableSlots"
                  type="number"
                  value={formData.availableSlots || 0}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev) => ({
                      ...prev,
                      availableSlots: Number(e.target.value),
                    }))
                  }
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 0 }}
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Điểm đến</InputLabel>
                  <Select
                    name="destinationIds"
                    multiple
                    value={formData.destinationIds || []}
                    onChange={handleSelectChange}
                    required
                    renderValue={(selected) =>
                      (selected as string[])
                        .map(
                          (id) =>
                            destinations.find((d) => d._id === id)?.tenDiaDiem ||
                            id
                        )
                        .join(", ")
                    }
                    sx={{ borderRadius: 2 }}
                  >
                    {destinations.map((destination) => (
                      <MenuItem key={destination._id} value={destination._id}>
                        {destination.tenDiaDiem}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Lịch trình</InputLabel>
                  <Select
                    name="scheduleId"
                    value={formData.scheduleId || ""}
                    onChange={handleSelectChange}
                    sx={{ borderRadius: 2 }}
                  >
                    <MenuItem value="">
                      <em>Không chọn</em>
                    </MenuItem>
                    {schedules.map((schedule) => (
                      <MenuItem key={schedule._id} value={schedule._id}>
                        {schedule.title}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Tên hướng dẫn viên"
                  name="guideName"
                  value={formData.guideName || ""}
                  onChange={handleInputChange}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Trạng thái</InputLabel>
                  <Select
                    name="status"
                    value={formData.status || "Available"}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {statusList.map((status) => (
                      <MenuItem key={status} value={status}>
                        {status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {currentImage && (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Ảnh hiện tại:
                      </Typography>
                      <img
                        src={currentImage}
                        alt="Current Tour"
                        style={{
                          width: "100px",
                          height: "100px",
                          objectFit: "contain",
                          border: "1px solid #e0e0e0",
                          borderRadius: "4px",
                        }}
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder-tour.png";
                        }}
                      />
                    </Box>
                  )}
                  <TextField
                    type="file"
                    name="image"
                    onChange={handleImageChange}
                    inputProps={{
                      accept: "image/jpeg,image/png,image/gif,image/jfif",
                    }}
                    required={!editTourId}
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
                    editTourId ? <Pencil size={18} /> : <Plus size={18} />
                  }
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  {editTourId ? "Cập Nhật" : "Thêm Tour"}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setEditTourId(null);
                    setFormData({
                      tourName: "",
                      description: "",
                      price: 0,
                      duration: 0,
                      startDate: "",
                      endDate: "",
                      departureLocation: "",
                      availableSlots: 0,
                      destinationIds: [],
                      guideName: "",
                      status: "Available",
                      scheduleId: "",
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
            Lọc Tour Có Sẵn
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
                <InputLabel>Địa điểm khởi hành</InputLabel>
                <Select
                  name="location"
                  value={filterData.location}
                  onChange={(e) =>
                    setFilterData({ ...filterData, location: e.target.value })
                  }
                  required
                  sx={{ borderRadius: 2 }}
                >
                  {departureLocationList.map((location) => (
                    <MenuItem key={location} value={location}>
                      {location}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Ngày bắt đầu"
                name="startDate"
                type="date"
                value={filterData.startDate}
                onChange={(e) =>
                  setFilterData({ ...filterData, startDate: e.target.value })
                }
                InputLabelProps={{ shrink: true }}
                required
                fullWidth
                variant="outlined"
                size="small"
                sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
              />
              <TextField
                label="Ngày kết thúc"
                name="endDate"
                type="date"
                value={filterData.endDate}
                onChange={(e) =>
                  setFilterData({ ...filterData, endDate: e.target.value })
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
                Lọc Tour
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

      {/* Tour Table */}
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
                  "Tên tour",
                  "Mô tả",
                  "Giá",
                  "Thời gian",
                  "Ngày bắt đầu",
                  "Ngày kết thúc",
                  "Địa điểm khởi hành",
                  "Số chỗ",
                  "Hướng dẫn viên",
                  "Trạng thái",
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
              {tours
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((tour) => (
                  <TableRow
                    key={tour._id}
                    sx={{
                      "&:hover": { bgcolor: "grey.100" },
                      transition: "background-color 0.2s",
                      opacity: tour.isLocked ? 0.5 : 1, // Dim locked tours
                    }}
                  >
                    <TableCell sx={{ textAlign: "center", py: 1.5 }}>
                      <img
                        src={`${Config.apiURLIMG}${tour.image}`}
                        alt={tour.tourName}
                        style={{
                          width: "100px",
                          height: "100px",
                          objectFit: "contain",
                          border: "1px solid #e0e0e0",
                          borderRadius: "4px",
                        }}
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder-tour.png";
                        }}
                      />
                    </TableCell>
                    <TableCell
                      sx={{ fontWeight: "medium", fontSize: "0.9rem" }}
                    >
                      {tour.tourName} {tour.isLocked ? "(Đã khóa)" : ""}
                    </TableCell>
                    <TableCell
                      sx={{
                        fontSize: "0.9rem",
                        maxWidth: "200px",
                        whiteSpace: "normal",
                      }}
                    >
                      {tour.description}
                    </TableCell>
                    <TableCell
                      sx={{
                        color: "success.main",
                        fontWeight: "medium",
                        fontSize: "0.9rem",
                      }}
                    >
                      {tour.price.toLocaleString("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      })}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tour.duration} ngày
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {new Date(tour.startDate).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tour.endDate
                        ? new Date(tour.endDate).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                        : "N/A"}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tour.departureLocation}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tour.availableSlots}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tour.guideName || "N/A"}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      <Box
                        sx={{
                          bgcolor:
                            tour.status === "Available"
                              ? "success.light"
                              : tour.status === "Full"
                              ? "warning.light"
                              : "error.light",
                          color: "white",
                          borderRadius: 1,
                          px: 1.5,
                          py: 0.5,
                          fontSize: "0.85rem",
                          display: "inline-block",
                        }}
                      >
                        {tour.status}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      <Box
                        sx={{
                          display: "flex",
                          gap: 1,
                          justifyContent: "center",
                        }}
                      >
                        <Tooltip title="Sửa tour">
                          <IconButton
                            color="primary"
                            onClick={() => handleEdit(tour)}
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
                        <Tooltip title={tour.isLocked ? "Mở khóa tour" : "Khóa tour"}>
                          <IconButton
                            color={tour.isLocked ? "warning" : "success"}
                            onClick={() => toggleTourLock(tour._id!, tour.isLocked)}
                            size="small"
                            sx={{
                              bgcolor: tour.isLocked ? "warning.light" : "success.light",
                              "&:hover": {
                                bgcolor: tour.isLocked ? "warning.main" : "success.main",
                              },
                              borderRadius: 1,
                            }}
                          >
                            {tour.isLocked ? "🔓" : "🔒"}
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
          count={tours.length}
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
    </Box>
  );
};

export default TourManagement;