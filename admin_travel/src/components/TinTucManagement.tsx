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
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Config } from "../config"; // Giả sử bạn có file config chứa API_URL

interface TinTuc {
  _id?: string;
  tieuDe: string;
  noiDung: string;
  hinhAnh?: string;
  loaiTin: string;
  ngayDang: string;
  tacGia: string;
}

const TinTucManagement: React.FC = () => {
  const [tinTucList, setTinTucList] = useState<TinTuc[]>([]);
  const [formData, setFormData] = useState<Partial<TinTuc>>({
    tieuDe: "",
    noiDung: "",
    hinhAnh: "",
    loaiTin: "Thông báo",
    tacGia: "Admin",
  });
  const [editTinTucId, setEditTinTucId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    tinTucId: string | null;
  }>({
    open: false,
    tinTucId: null,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const loaiTinList = ["Thông báo", "Sự kiện", "Tin tức", "Khuyến mãi"];

  // Fetch tin tức
  useEffect(() => {
    const fetchTinTuc = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Không tìm thấy token đăng nhập.");
        const response = await axios.get(`${Config.apiTinTuc}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // 🪵 Debug
        console.log("Tin tức nhận được:", response.data);

        setTinTucList(response.data.tinTucs);
      } catch (err: any) {
        setError(err.response?.data?.thongBao || err.message);
      }
    };
    fetchTinTuc();
  }, []);

  // Handle input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (e: SelectChangeEvent<string>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleEdit = (tinTuc: TinTuc) => {
  setEditTinTucId(tinTuc._id!);

  // Đảm bảo loaiTin là chuỗi hoặc fallback về "Thông báo"
  const loaiTinSafe = typeof tinTuc.loaiTin === "string" && tinTuc.loaiTin.trim() !== ""
    ? tinTuc.loaiTin
    : "Thông báo";

  setFormData({
    tieuDe: tinTuc.tieuDe,
    noiDung: tinTuc.noiDung,
    loaiTin: loaiTinSafe,
    tacGia: tinTuc.tacGia || "Admin",
    ngayDang: new Date(tinTuc.ngayDang).toISOString().split("T")[0],
    hinhAnh: tinTuc.hinhAnh,
  });

  setCurrentImage(
    tinTuc.hinhAnh ? `${Config.apiURLIMG}${tinTuc.hinhAnh}` : null
  );
  setImageFile(null);
  setShowForm(true);
};


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // Corrected: Added parentheses and semicolon
    // Removed the incomplete line that was causing a syntax error: "mx:-dose"multipart/form-data" });"
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          data.append(key, value.toString());
        }
      });
      if (imageFile) {
        data.append("hinhAnh", imageFile);
      }

      if (editTinTucId) {
        const response = await axios.put(
          `${Config.apiTinTuc}/${editTinTucId}`,
          data,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        setTinTucList(
          tinTucList.map((tin) =>
            tin._id === editTinTucId ? response.data.tinTuc : tin
          )
        );
        setSuccess("Cập nhật tin tức thành công.");
        setEditTinTucId(null);
        setCurrentImage(null);
      } else {
        const response = await axios.post(`${Config.apiTinTuc}`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        setTinTucList([...tinTucList, response.data.tinTuc]);
        setSuccess("Thêm tin tức thành công.");
      }
      setFormData({
        tieuDe: "",
        noiDung: "",
        loaiTin: "Thông báo",
        tacGia: "Admin",
        // Added ngayDang and hinhAnh to reset properly, as they were missing
        ngayDang: "",
        hinhAnh: "",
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
      await axios.delete(`${Config.apiTinTuc}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTinTucList(tinTucList.filter((tin) => tin._id !== id));
      setSuccess("Xóa tin tức thành công.");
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
        {" "}
        {/* Corrected: alignItems was incomplete */}
        <Typography variant="h4" fontWeight="bold" color="primary.main">
          Quản Lý Tin Tức
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus size={20} />}
          onClick={() => {
            setShowForm(true);
            setEditTinTucId(null);
            setFormData({
              tieuDe: "",
              noiDung: "",
              loaiTin: "Thông báo",
              tacGia: "Admin",
              // Added ngayDang and hinhAnh to reset properly
              ngayDang: "",
              hinhAnh: "",
            });
            setImageFile(null);
            setCurrentImage(null);
          }}
          sx={{ borderRadius: 2, px: 4, py: 1.5, fontWeight: "medium" }}
        >
          Thêm Tin Tức
        </Button>
      </Box>

      {/* Add/Edit Tin Tức Form */}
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
              {editTinTucId ? "Cập Nhật Tin Tức" : "Thêm Tin Tức Mới"}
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
                  label="Tiêu đề"
                  name="tieuDe"
                  value={formData.tieuDe || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Loại tin</InputLabel>
                  <Select
                    name="loaiTin"
                    value={formData.loaiTin || "Thông báo"}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        loaiTin: e.target.value,
                      }))
                    }
                    required
                    sx={{ borderRadius: 2 }}
                  >
                    {loaiTinList.map((loai) => (
                      <MenuItem key={loai} value={loai}>
                        {loai}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Nội dung"
                  name="noiDung"
                  value={formData.noiDung || ""}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  multiline
                  rows={4}
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <TextField
                  label="Tác giả"
                  name="tacGia"
                  value={formData.tacGia || "Admin"}
                  onChange={handleInputChange}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ "& .MuiInputBase-root": { borderRadius: 2 } }}
                />
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {currentImage && (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Ảnh hiện tại:
                      </Typography>
                      <img
                        src={currentImage}
                        alt="Current Tin Tức"
                        style={{
                          width: "100px",
                          height: "100px",
                          objectFit: "contain",
                          border: "1px solid #e0e0e0",
                          borderRadius: "4px",
                        }}
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder-image.png";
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
                    editTinTucId ? <Pencil size={18} /> : <Plus size={18} />
                  }
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  {editTinTucId ? "Cập Nhật" : "Thêm Tin"}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setEditTinTucId(null);
                    setFormData({
                      tieuDe: "",
                      noiDung: "",
                      loaiTin: "Thông báo",
                      tacGia: "Admin",
                      // Added ngayDang and hinhAnh to reset properly
                      ngayDang: "",
                      hinhAnh: "",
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

      {/* Tin Tức Table */}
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
                  "Tiêu đề",
                  "Loại tin",
                  "Tác giả",
                  "Ngày đăng",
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
              {tinTucList
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .filter(
                  (tin): tin is TinTuc => tin !== undefined && tin !== null
                )
                .map((tin) => (
                  <TableRow key={tin._id}>
                    <TableCell sx={{ textAlign: "center", py: 1.5 }}>
                      {tin.hinhAnh ? (
                        <img
                          src={`${Config.apiURLIMG}${tin.hinhAnh}`}
                          alt={tin.tieuDe}
                          style={{
                            width: "100px",
                            height: "100px",
                            objectFit: "contain",
                            border: "1px solid #e0e0e0",
                            borderRadius: "4px",
                          }}
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder-image.png";
                          }}
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          Không có ảnh
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell
                      sx={{ fontWeight: "medium", fontSize: "0.9rem" }}
                    >
                      {tin.tieuDe}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tin.loaiTin}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tin.tacGia}
                    </TableCell>
                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tin.ngayDang
                        ? new Date(tin.ngayDang).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                        : "Không rõ"}
                    </TableCell>
                    <TableCell sx={{ textAlign: "center" }}>
                      <Box
                        sx={{
                          display: "flex",
                          gap: 1,
                          justifyContent: "center",
                        }}
                      >
                        <Tooltip title="Sửa tin tức">
                          <IconButton
                            color="primary"
                            onClick={() => handleEdit(tin)}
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
                        <Tooltip title="Xóa tin tức">
                          <IconButton
                            color="error"
                            onClick={() =>
                              setDeleteConfirm({
                                open: true,
                                tinTucId: tin._id!,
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
                ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={tinTucList.length}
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
        onClose={() => setDeleteConfirm({ open: false, tinTucId: null })}
        PaperProps={{ sx: { borderRadius: 2, p: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold", color: "text.primary" }}>
          Xác nhận xóa
        </DialogTitle>
        <DialogContent sx={{ marginTop: "10px" }}>
          <DialogContentText sx={{ color: "text.secondary" }}>
            Bạn có chắc chắn muốn xóa tin tức này? Hành động này không thể hoàn
            tác.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteConfirm({ open: false, tinTucId: null })}
            color="inherit"
            sx={{ borderRadius: 2, px: 3 }}
          >
            Hủy
          </Button>
          <Button
            onClick={() => {
              if (deleteConfirm.tinTucId) {
                handleDelete(deleteConfirm.tinTucId);
                setDeleteConfirm({ open: false, tinTucId: null });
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

export default TinTucManagement;
