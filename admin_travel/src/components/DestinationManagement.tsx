import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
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
  Chip,
} from "@mui/material";
import { SelectChangeEvent } from "@mui/material/Select"; // Import SelectChangeEvent
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Config } from "../config";

interface Destination {
  _id?: string;
  tenDiaDiem: string;
  moTa: string;
  hinhAnh: string[];
  kinhDo: number;
  viDo: number;
  loaiDiaDiem: string;
  trangThai: string;
  thanhPhoId: string;
  createdAt?: string;
}

interface ThanhPho {
  _id: string;
  tenThanhPho: string;
}

const DestinationManagement: React.FC = () => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [thanhPhoList, setThanhPhoList] = useState<ThanhPho[]>([]);
  const [formData, setFormData] = useState<Partial<Destination>>({
    tenDiaDiem: "",
    moTa: "",
    kinhDo: 0,
    viDo: 0,
    loaiDiaDiem: "Khác",
    trangThai: "Active",
    thanhPhoId: "",
  });
  const [editDestinationId, setEditDestinationId] = useState<string | null>(
    null
  );
  const [showForm, setShowForm] = useState<boolean>(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [currentImages, setCurrentImages] = useState<string[]>([]);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    destinationId: string | null;
  }>({
    open: false,
    destinationId: null,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const loaiDiaDiemList = [
    "Thành phố",
    "Bãi biển",
    "Núi rừng",
    "Di tích",
    "Khác",
  ];
  const trangThaiList = ["Active", "Hidden"];

  // Fetch destinations and cities
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Không tìm thấy token đăng nhập.");

        // Fetch destinations
        const destinationResponse = await axios.get(
          `${Config.apiDestination}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setDestinations(
          destinationResponse.data.data || destinationResponse.data
        );

        // Fetch cities
        const thanhPhoResponse = await axios.get(`${Config.apiThanhPho}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setThanhPhoList(thanhPhoResponse.data.data || thanhPhoResponse.data);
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
      [name]:
        name === "kinhDo" || name === "viDo" ? parseFloat(value) || 0 : value,
    }));
  };

  // Updated handleSelectChange to use SelectChangeEvent
  const handleSelectChange = (e: SelectChangeEvent<string>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name!]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImageFiles(Array.from(e.target.files));
    }
  };

  const handleEdit = (destination: Destination) => {
    setEditDestinationId(destination._id!);
    setFormData({
      ...destination,
    });
    setCurrentImages(
     destination.hinhAnh.map((img) => `${Config.apiURLIMG.replace(/\/$/, "")}/uploads/${img}`)
    );
    setImageFiles([]);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        data.append(key, value.toString());
      }
    });
    imageFiles.forEach((file) => {
      data.append("hinhAnh", file);
    });

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      if (editDestinationId) {
        const response = await axios.put(
          `${Config.apiDestination}/${editDestinationId}`,
          data,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        setDestinations(
          destinations.map((dest) =>
            dest._id === editDestinationId
              ? response.data.data || response.data
              : dest
          )
        );
        setSuccess("Cập nhật địa điểm thành công.");
        setEditDestinationId(null);
        setCurrentImages([]);
      } else {
        const response = await axios.post(`${Config.apiDestination}`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        setDestinations([...destinations, response.data.data || response.data]);
        setSuccess("Thêm địa điểm thành công.");
      }
      setFormData({
        tenDiaDiem: "",
        moTa: "",
        kinhDo: 0,
        viDo: 0,
        loaiDiaDiem: "Khác",
        trangThai: "Active",
        thanhPhoId: "",
      });
      setImageFiles([]);
      setCurrentImages([]);
      setShowForm(false);
    } catch (err: any) {
      setError(err.response?.data?.thongBao || err.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      await axios.delete(`${Config.apiDestination}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDestinations(destinations.filter((dest) => dest._id !== id));
      setSuccess("Xóa địa điểm thành công.");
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
          Quản Lý Địa Điểm Du Lịch
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus size={20} />}
          onClick={() => {
            setShowForm(true);
            setEditDestinationId(null);
            setFormData({
              tenDiaDiem: "",
              moTa: "",
              kinhDo: 0,
              viDo: 0,
              loaiDiaDiem: "Khác",
              trangThai: "Active",
              thanhPhoId: "",
            });
            setImageFiles([]);
            setCurrentImages([]);
          }}
          sx={{ borderRadius: 2, px: 4, py: 1.5, fontWeight: "medium" }}
        >
          Thêm Địa Điểm
        </Button>
      </Box>

      {/* Add/Edit Destination Form */}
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
              {editDestinationId ? "Cập Nhật Địa Điểm" : "Thêm Địa Điểm Mới"}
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
                  label="Tên địa điểm"
                  name="tenDiaDiem"
                  value={formData.tenDiaDiem || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Loại địa điểm</InputLabel>
                  <Select
                    name="loaiDiaDiem"
                    value={formData.loaiDiaDiem || "Khác"}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {loaiDiaDiemList.map((loai) => (
                      <MenuItem key={loai} value={loai}>
                        {loai}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Mô tả"
                  name="moTa"
                  value={formData.moTa || ""}
                  onChange={handleInputChange}
                  multiline
                  rows={3}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Thành phố</InputLabel>
                  <Select
                    name="thanhPhoId"
                    value={formData.thanhPhoId || ""}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {thanhPhoList.map((thanhPho) => (
                      <MenuItem key={thanhPho._id} value={thanhPho._id}>
                        {thanhPho.tenThanhPho}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Kinh độ"
                  name="kinhDo"
                  type="number"
                  value={formData.kinhDo || 0}
                  onChange={handleInputChange}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Vĩ độ"
                  name="viDo"
                  type="number"
                  value={formData.viDo || 0}
                  onChange={handleInputChange}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Trạng thái</InputLabel>
                  <Select
                    name="trangThai"
                    value={formData.trangThai || "Active"}
                    onChange={handleSelectChange}
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {trangThaiList.map((status) => (
                      <MenuItem key={status} value={status}>
                        {status === "Active" ? "Hiển thị" : "Ẩn"}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {currentImages.length > 0 && (
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Ảnh hiện tại:
                      </Typography>
                      {currentImages.map((img, index) => (
                        <img
                          key={index}
                          src={img}
                          alt={`Current Destination ${index}`}
                          style={{
                            width: "100px",
                            height: "100px",
                            objectFit: "contain",
                            border: "1px solid #e0e0e0",
                            borderRadius: "4px",
                          }}
                          onError={(e) => {
                            e.currentTarget.src =
                              "/placeholder-destination.png";
                          }}
                        />
                      ))}
                    </Box>
                  )}
                  <TextField
                    type="file"
                    name="hinhAnh"
                    onChange={handleImageChange}
                    inputProps={{
                      accept: "image/jpeg,image/png,image/gif,image/jfif",
                      multiple: true,
                    }}
                    required={!editDestinationId}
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
                    editDestinationId ? (
                      <Pencil size={18} />
                    ) : (
                      <Plus size={18} />
                    )
                  }
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  {editDestinationId ? "Cập Nhật" : "Thêm Địa Điểm"}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setEditDestinationId(null);
                    setFormData({
                      tenDiaDiem: "",
                      moTa: "",
                      kinhDo: 0,
                      viDo: 0,
                      loaiDiaDiem: "Khác",
                      trangThai: "Active",
                      thanhPhoId: "",
                    });
                    setImageFiles([]);
                    setCurrentImages([]);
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

      {/* Destination Table */}
      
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
                  "Tên địa điểm",
                  "Loại địa điểm",
                  "Thành phố",
                  "Kinh độ",
                  "Vĩ độ",
                  "Trạng thái",
                  "Ngày tạo",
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
  {destinations
    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
    .map((destination) => {
      console.log('destination.thanhPhoId:', destination.thanhPhoId);
      console.log('thanhPhoList:', thanhPhoList);

      return (
        <TableRow
          key={destination._id}
          sx={{
            "&:hover": { bgcolor: "grey.100" },
            transition: "background-color 0.2s",
          }}
        >
          <TableCell sx={{ textAlign: "center", py: 1.5 }}>
            <Box
              sx={{
                display: "flex",
                gap: 1,
                justifyContent: "center",
              }}
            >
              {Array.isArray(destination.hinhAnh) &&
                destination.hinhAnh.map((img, index) => {
                  const fullImgUrl = `${Config.apiURLIMG.replace(
                    /\/$/,
                    ""
                  )}/uploads/${img}`;
                  console.log(`Hình ảnh ${index + 1}:`, fullImgUrl);

                  return (
                    <img
                      key={index}
                      src={fullImgUrl}
                      alt={destination.tenDiaDiem}
                      style={{
                        width: "60px",
                        height: "60px",
                        objectFit: "contain",
                        border: "1px solid #e0e0e0",
                        borderRadius: "4px",
                      }}
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder-destination.png";
                      }}
                    />
                  );
                })}
            </Box>
          </TableCell>

          <TableCell sx={{ fontWeight: "medium", fontSize: "0.9rem" }}>
            {destination.tenDiaDiem}
          </TableCell>
          <TableCell sx={{ fontSize: "0.9rem" }}>
            {destination.loaiDiaDiem}
          </TableCell>
          <TableCell sx={{ fontSize: "0.9rem" }}>
  {(destination.thanhPhoId as { tenThanhPho?: string })?.tenThanhPho || "N/A"}
</TableCell>



          <TableCell sx={{ fontSize: "0.9rem" }}>
            {destination.kinhDo}
          </TableCell>
          <TableCell sx={{ fontSize: "0.9rem" }}>
            {destination.viDo}
          </TableCell>
          <TableCell sx={{ textAlign: "center" }}>
            <Chip
              label={
                destination.trangThai === "Active" ? "Hiển thị" : "Ẩn"
              }
              color={
                destination.trangThai === "Active" ? "success" : "error"
              }
              size="small"
              sx={{ fontWeight: "medium" }}
            />
          </TableCell>
          <TableCell sx={{ fontSize: "0.9rem" }}>
            {new Date(destination.createdAt!).toLocaleDateString("vi-VN", {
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
              <Tooltip title="Sửa địa điểm">
                <IconButton
                  color="primary"
                  onClick={() => handleEdit(destination)}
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
              <Tooltip title="Xóa địa điểm">
                <IconButton
                  color="error"
                  onClick={() =>
                    setDeleteConfirm({
                      open: true,
                      destinationId: destination._id!,
                    })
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
      );
    })}
</TableBody>

          </Table>
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={destinations.length}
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

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, destinationId: null })}
        PaperProps={{ sx: { borderRadius: 2, p: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold", color: "text.primary" }}>
          Xác nhận xóa
        </DialogTitle>
        <DialogContent sx={{ marginTop: "10px" }}>
          <DialogContentText sx={{ color: "text.secondary" }}>
            Bạn có chắc chắn muốn xóa địa điểm này? Hành động này không thể hoàn
            tác.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() =>
              setDeleteConfirm({ open: false, destinationId: null })
            }
            color="inherit"
            sx={{ borderRadius: 2, px: 3 }}
          >
            Hủy
          </Button>
          <Button
            onClick={() => {
              if (deleteConfirm.destinationId) {
                handleDelete(deleteConfirm.destinationId);
                setDeleteConfirm({ open: false, destinationId: null });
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

export default DestinationManagement;
