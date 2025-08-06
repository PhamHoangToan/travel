import React, { useEffect, useState } from "react";
import axios from "axios";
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
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Config } from "../config";

interface TourOption {
  _id?: string;
  tourId: { _id: string; tourName: string };
  title: string;
  price: number;
}

interface Tour {
  _id: string;
  tourName: string;
}

const TourOptionManagement: React.FC = () => {
  const [tourOptions, setTourOptions] = useState<TourOption[]>([]);
  const [tours, setTours] = useState<Tour[]>([]);
  const [formData, setFormData] = useState<Partial<TourOption>>({
    tourId: { _id: "", tourName: "" },
    title: "",
    price: 0,
  });
  const [editTourOptionId, setEditTourOptionId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [filterData, setFilterData] = useState({
    tourId: "",
  });
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; tourOptionId: string | null }>({
    open: false,
    tourOptionId: null,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Fetch tour options and tours
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Không tìm thấy token đăng nhập.");

        // Fetch tour options
        const tourOptionResponse = await axios.get(`${Config.apiTourOption}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTourOptions(tourOptionResponse.data);

        // Fetch tours for dropdown
        const tourResponse = await axios.get(`${Config.apiTour}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log("📥 Dữ liệu tour nhận được:", tourResponse.data);
        setTours(tourResponse.data);
      } catch (err: any) {
        setError(err.response?.data?.thongBao || err.message);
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
      [name]: name === "price" ? parseFloat(value) : value,
    }));
  };

  const handleSelectChange = (e: SelectChangeEvent<string>) => {
  const selectedId = e.target.value;
  const selectedTour = tours.find((tour) => tour._id === selectedId);
  if (selectedTour) {
    setFormData((prev) => ({
      ...prev,
      tourId: {
        _id: selectedTour._id,
        tourName: selectedTour.tourName,
      },
    }));
  }
};


  const handleEdit = (tourOption: TourOption) => {
    setEditTourOptionId(tourOption._id!);
    setFormData(tourOption);
    setShowForm(true);
  };

 const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError("");
  setSuccess("");

  if (!formData.tourId || !formData.tourId._id) {
    setError("Vui lòng chọn tour.");
    return;
  }
  if (!formData.title || formData.title.trim() === "") {
    setError("Tên tùy chọn không được để trống.");
    return;
  }
  if (formData.price === undefined || formData.price < 0 || isNaN(formData.price)) {
    setError("Giá phải là số không âm.");
    return;
  }

  const dataToSend = {
    tourId: formData.tourId._id,
    title: formData.title,
    price: formData.price,
  };

  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Không tìm thấy token đăng nhập.");

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    if (editTourOptionId) {
      const response = await axios.put(
        `${Config.apiTourOption}/${editTourOptionId}`,
        dataToSend,
        { headers }
      );
      setTourOptions(
        tourOptions.map((option) =>
          option._id === editTourOptionId ? response.data : option
        )
      );
      setSuccess("Cập nhật tùy chọn tour thành công.");
      setEditTourOptionId(null);
    } else {
      console.log("🚀 Dữ liệu gửi lên:", dataToSend);
      const response = await axios.post(`${Config.apiTourOption}`, dataToSend, { headers });
      setTourOptions([...tourOptions, response.data]);
      setSuccess("Thêm tùy chọn tour thành công.");
    }

    setFormData({
      tourId: { _id: "", tourName: "" },
      title: "",
      price: 0,
    });
    setShowForm(false);
  } catch (err: any) {
    setError(err.response?.data?.thongBao || err.message);
  }
};

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      await axios.delete(`${Config.apiTourOption}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTourOptions(tourOptions.filter((option) => option._id !== id));
      setSuccess("Xóa tùy chọn tour thành công.");
    } catch (err: any) {
      setError(err.response?.data?.thongBao || err.message);
    }
  };

  const handleFilterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      const response = await axios.get(`${Config.apiTourOption}/filter`, {
        params: filterData,
        headers: { Authorization: `Bearer ${token}` },
      });
      setTourOptions(response.data);
      setSuccess("Lọc tùy chọn tour thành công.");
      setPage(0);
    } catch (err: any) {
      setError(err.response?.data?.thongBao || err.message);
    }
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box sx={{ maxWidth: "1200px", mx: "auto", p: 4, bgcolor: "#f5f5f5" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4 }}>
        <Typography variant="h4" fontWeight="bold" color="primary.main">
          Quản Lý Tùy Chọn Tour
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus size={20} />}
          onClick={() => {
            setShowForm(true);
            setEditTourOptionId(null);
            setFormData({
              tourId: { _id: "", tourName: "" },
              title: "",
              price: 0,
            });
          }}
          sx={{ borderRadius: 2, px: 4, py: 1.5, fontWeight: "medium" }}
        >
          Thêm Tùy Chọn Mới
        </Button>
      </Box>

      {/* Add/Edit Tour Option Form */}
      <Collapse in={showForm} timeout={300}>
        <Card sx={{ mb: 4, p: 3, borderRadius: 3, boxShadow: 3, bgcolor: "background.paper" }}>
          <CardContent>
            <Typography variant="h6" fontWeight="medium" gutterBottom color="text.primary">
              {editTourOptionId ? "Cập Nhật Tùy Chọn Tour" : "Thêm Tùy Chọn Tour Mới"}
            </Typography>
            <form onSubmit={handleSubmit}>
              <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Tour</InputLabel>
                  <Select
                    name="tourId"
                   value={(formData.tourId && formData.tourId._id) || ""}

                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    <MenuItem value="">
                      <em>Chọn tour</em>
                    </MenuItem>
                    {tours.map((tour) => (
                      <MenuItem key={tour._id} value={tour._id}>
                        {tour.tourName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Tên tùy chọn"
                  name="title"
                  value={formData.title || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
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
              </Box>
              <Box sx={{ mt: 3, display: "flex", gap: 2, justifyContent: "flex-end" }}>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  startIcon={editTourOptionId ? <Pencil size={18} /> : <Plus size={18} />}
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  {editTourOptionId ? "Cập Nhật" : "Thêm Tùy Chọn"}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setEditTourOptionId(null);
                    setFormData({
                      tourId: { _id: "", tourName: "" },
                      title: "",
                      price: 0,
                    });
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
      <Card sx={{ mb: 4, p: 3, borderRadius: 3, boxShadow: 3, bgcolor: "background.paper" }}>
        <CardContent>
          <Typography variant="h6" fontWeight="medium" gutterBottom color="text.primary">
            Lọc Tùy Chọn Tour
          </Typography>
          <form onSubmit={handleFilterSubmit}>
            <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "1fr" } }}>
              <FormControl fullWidth variant="outlined" size="small">
                <InputLabel>Tour</InputLabel>
                <Select
                  name="tourId"
                  value={filterData.tourId}
                  onChange={(e) => setFilterData({ ...filterData, tourId: e.target.value })}
                  sx={{ borderRadius: 2 }}
                >
                  <MenuItem value="">
                    <em>Tất cả tour</em>
                  </MenuItem>
                  {tours.map((tour) => (
                    <MenuItem key={tour._id} value={tour._id}>
                      {tour.tourName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
              <Button
                type="submit"
                variant="contained"
                color="success"
                startIcon={<Plus size={18} />}
                sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
              >
                Lọc Tùy Chọn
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
        <Alert severity="error" sx={{ borderRadius: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      </Snackbar>
      <Snackbar
        open={!!success}
        autoHideDuration={3000}
        onClose={() => setSuccess("")}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity="success" sx={{ borderRadius: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      </Snackbar>

      {/* Tour Option Table */}
      <Card sx={{ borderRadius: 3, boxShadow: 3, overflowX: "auto", bgcolor: "background.paper" }}>
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead sx={{ bgcolor: "primary.dark" }}>
              <TableRow>
                {["Tour", "Tên tùy chọn", "Giá", "Hành động"].map((header) => (
                  <TableCell
                    key={header}
                    sx={{
                      fontWeight: "bold",
                      color: "white",
                      py: 1.5,
                      textAlign: header === "Hành động" ? "center" : "left",
                      fontSize: "0.9rem",
                    }}
                  >
                    {header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {tourOptions
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((option) => (
                  <TableRow
                    key={option._id}
                    sx={{
                      "&:hover": { bgcolor: "grey.100" },
                      transition: "background-color 0.2s",
                    }}
                  >
                   <TableCell sx={{ fontWeight: "medium", fontSize: "0.9rem" }}>
  {option.tourId?.tourName || "N/A"}
</TableCell>




                    <TableCell sx={{ fontSize: "0.9rem" }}>{option.title}</TableCell>
                    <TableCell
                      sx={{
                        color: "success.main",
                        fontWeight: "medium",
                        fontSize: "0.9rem",
                      }}
                    >
                      {option.price.toLocaleString("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      })}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      <Box sx={{ display: "flex", gap: 1, justifyContent: "center" }}>
                        <Tooltip title="Sửa tùy chọn">
                          <IconButton
                            color="primary"
                            onClick={() => handleEdit(option)}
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
                        <Tooltip title="Xóa tùy chọn">
                          <IconButton
                            color="error"
                            onClick={() =>
                              setDeleteConfirm({ open: true, tourOptionId: option._id! })
                            }
                            size="small"
                            sx={{
                              bgcolor: "error.light",
                              "&:hover": { bgcolor: "error.main" },
                              borderRadius: 1,
                            }}
                          >
                            <Trash2 size={18} />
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
          count={tourOptions.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Số dòng mỗi trang:"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count}`}
          sx={{ bgcolor: "background.paper", borderTop: "1px solid #e0e0e0" }}
        />
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, tourOptionId: null })}
        PaperProps={{ sx: { borderRadius: 2, p: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold", color: "text.primary" }}>
          Xác nhận xóa
        </DialogTitle>
        <DialogContent sx={{ marginTop: "10px" }}>
          <DialogContentText sx={{ color: "text.secondary" }}>
            Bạn có chắc chắn muốn xóa tùy chọn tour này? Hành động này không thể hoàn tác.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteConfirm({ open: false, tourOptionId: null })}
            color="inherit"
            sx={{ borderRadius: 2, px: 3 }}
          >
            Hủy
          </Button>
          <Button
            onClick={() => {
              if (deleteConfirm.tourOptionId) {
                handleDelete(deleteConfirm.tourOptionId);
                setDeleteConfirm({ open: false, tourOptionId: null });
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

export default TourOptionManagement;