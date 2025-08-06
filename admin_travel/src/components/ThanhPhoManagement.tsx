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

interface ThanhPho {
  _id?: string;
  tenThanhPho: string;
  hinhAnh: string;
  createdAt?: string;
  updatedAt?: string;
}

const ThanhPhoManagement: React.FC = () => {
  const [thanhPhoList, setThanhPhoList] = useState<ThanhPho[]>([]);
  const [formData, setFormData] = useState<Partial<ThanhPho>>({
    tenThanhPho: "",
    hinhAnh: "",
  });
  const [editThanhPhoId, setEditThanhPhoId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [error, setError] = useState<string>(""); // Corrected: Added useState<string>("")
  const [success, setSuccess] = useState<string>("");
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    thanhPhoId: string | null;
  }>({
    open: false,
    thanhPhoId: null,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Fetch thành phố
  useEffect(() => {
    const fetchThanhPho = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Không tìm thấy token đăng nhập.");
        const response = await axios.get(`${Config.apiThanhPho}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setThanhPhoList(response.data);
      } catch (err: any) {
        setError(err.response?.data?.thongBao || err.message);
      }
    };
    fetchThanhPho();
  }, []);

  // Handle input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleEdit = (thanhPho: ThanhPho) => {
    setEditThanhPhoId(thanhPho._id!);
    setFormData({
      tenThanhPho: thanhPho.tenThanhPho,
      hinhAnh: thanhPho.hinhAnh,
    });
    setCurrentImage(
      thanhPho.hinhAnh ? `${Config.imagePath}/${thanhPho.hinhAnh}` : null
    );
    setImageFile(null);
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
    if (imageFile) {
      data.append("hinhAnh", imageFile);
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");
      if (editThanhPhoId) {
  const response = await axios.put(
    `${Config.apiThanhPho}/${editThanhPhoId}`,
    data,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    }
  );
  setThanhPhoList(
    thanhPhoList.map((tp) =>
      tp._id === editThanhPhoId ? response.data.data : tp
    )
  );
  setSuccess("Cập nhật thành phố thành công.");
  setEditThanhPhoId(null);
  setCurrentImage(null);
} else {
  const response = await axios.post(`${Config.apiThanhPho}`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "multipart/form-data",
    },
  });
  setThanhPhoList([...thanhPhoList, response.data.data]);
  setSuccess("Thêm thành phố thành công.");
}

      setFormData({
        tenThanhPho: "",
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
      await axios.delete(`${Config.apiThanhPho}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setThanhPhoList(thanhPhoList.filter((tp) => tp._id !== id));
      setSuccess("Xóa thành phố thành công.");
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
          Quản Lý Thành Phố
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus size={20} />}
          onClick={() => {
            setShowForm(true);
            setEditThanhPhoId(null);
            setFormData({
              tenThanhPho: "",
              hinhAnh: "",
            });
            setImageFile(null);
            setCurrentImage(null);
          }}
          sx={{ borderRadius: 2, px: 4, py: 1.5, fontWeight: "medium" }}
        >
          Thêm Thành Phố
        </Button>
      </Box>

      {/* Add/Edit Thành Phố Form */}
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
              {editThanhPhoId ? "Cập Nhật Thành Phố" : "Thêm Thành Phố Mới"}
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
                  label="Tên thành phố"
                  name="tenThanhPho"
                  value={formData.tenThanhPho || ""}
                  onChange={handleInputChange}
                  required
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
                        alt="Current Thanh Pho"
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
                    required={!editThanhPhoId}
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
                    editThanhPhoId ? <Pencil size={18} /> : <Plus size={18} />
                  }
                  sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: "medium" }}
                >
                  {editThanhPhoId ? "Cập Nhật" : "Thêm Thành Phố"}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    setEditThanhPhoId(null);
                    setFormData({
                      tenThanhPho: "",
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

      {/* Thành Phố Table */}
      <Card
        sx={{
          borderRadius: 3,
          boxShadow: 3,
          overflowX: "auto",
          bgcolor: "background.paper",
        }}
      >
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead sx={{ bgcolor: "primary.dark" }}>
              <TableRow>
                {[
                  "Hình ảnh",
                  "Tên thành phố",
                  "Ngày tạo",
                  "Ngày cập nhật",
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
              {thanhPhoList
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .filter((tp) => tp && typeof tp === "object") // tránh phần tử undefined/null
                .map((tp) => (
                  <TableRow
                    key={tp._id}
                    sx={{
                      "&:hover": { bgcolor: "grey.100" },
                      transition: "background-color 0.2s",
                    }}
                  >
                    <TableCell sx={{ textAlign: "center", py: 1.5 }}>
                      {tp.hinhAnh ? (
                        <img
                          src={`${Config.imagePath}/${tp.hinhAnh}`}
                          alt={tp.tenThanhPho || "Hình ảnh"}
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
                      {tp.tenThanhPho || "Không rõ"}
                    </TableCell>

                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tp.createdAt
                        ? new Date(tp.createdAt).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                        : "N/A"}
                    </TableCell>

                    <TableCell sx={{ fontSize: "0.9rem" }}>
                      {tp.updatedAt
                        ? new Date(tp.updatedAt).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                        : "N/A"}
                    </TableCell>

                    <TableCell sx={{ textAlign: "center" }}>
                      <Box
                        sx={{
                          display: "flex",
                          gap: 1,
                          justifyContent: "center",
                        }}
                      >
                        <Tooltip title="Sửa thành phố">
                          <IconButton
                            color="primary"
                            onClick={() => handleEdit(tp)}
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
                        <Tooltip title="Xóa thành phố">
                          <IconButton
                            color="error"
                            onClick={() =>
                              setDeleteConfirm({
                                open: true,
                                thanhPhoId: tp._id || "",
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
          count={thanhPhoList.length}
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
        onClose={() => setDeleteConfirm({ open: false, thanhPhoId: null })}
        PaperProps={{ sx: { borderRadius: 2, p: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: "bold", color: "text.primary" }}>
          Xác nhận xóa
        </DialogTitle>
        <DialogContent sx={{ marginTop: "10px" }}>
          <DialogContentText sx={{ color: "text.secondary" }}>
            Bạn có chắc chắn muốn xóa thành phố này? Hành động này không thể
            hoàn tác.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteConfirm({ open: false, thanhPhoId: null })}
            color="inherit"
            sx={{ borderRadius: 2, px: 3 }}
          >
            Hủy
          </Button>
          <Button
            onClick={() => {
              if (deleteConfirm.thanhPhoId) {
                handleDelete(deleteConfirm.thanhPhoId);
                setDeleteConfirm({ open: false, thanhPhoId: null });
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

export default ThanhPhoManagement;
