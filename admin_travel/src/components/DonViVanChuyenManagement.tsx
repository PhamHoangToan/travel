// DonViVanChuyenManagement.tsx

import React, { useEffect, useState } from "react";
import axios from "axios";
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
} from "@mui/material";
import { Delete, Edit } from "@mui/icons-material";
import { Config } from "../config";

interface DonViVanChuyen {
  _id: string;
  companyName: string;
  email: string;
  phoneNumber: string;
  address: string;
  status: "Active" | "Inactive";
  isLocked: boolean;
  isFirstLogin?: boolean;
  thoiGianHopDongBatDau?: string;
  thoiGianHopDongKetThuc?: string;
  matKhau?: string;
}

const DonViVanChuyenManagement: React.FC = () => {
  const [agencies, setAgencies] = useState<DonViVanChuyen[]>([]);
  const [form, setForm] = useState<Partial<DonViVanChuyen>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  useEffect(() => {
    fetchAgencies();
  }, []);

  const fetchAgencies = async () => {
    try {
      const res = await axios.get(`${Config.apiURL}/donvivanchuyen`);
      setAgencies(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmit = async () => {
    try {
      const payload = { ...form };

      if (editingId && !form.matKhau) {
        delete payload.matKhau;
      }

      if (editingId) {
        await axios.put(
          `${Config.apiURL}/donvivanchuyen/${editingId}`,
          payload
        );
        setSnackbar({
          open: true,
          message: "Cập nhật thành công",
          severity: "success",
        });
      } else {
        await axios.post(`${Config.apiURL}/donvivanchuyen`, payload);
        setSnackbar({
          open: true,
          message: "Thêm mới thành công",
          severity: "success",
        });
      }

      setForm({});
      setEditingId(null);
      setOpen(false);
      fetchAgencies();
    } catch (error: any) {
      const msg = error?.response?.data?.message || "Lỗi xử lý dữ liệu";
      setSnackbar({ open: true, message: msg, severity: "error" });
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa?")) {
      await axios.delete(`${Config.apiURL}/donvivanchuyen/${id}`);
      fetchAgencies();
    }
  };

  const handleToggleStatus = async (
    id: string,
    currentStatus: "Active" | "Inactive"
  ) => {
    const newStatus = currentStatus === "Active" ? "Inactive" : "Active";
    await axios.patch(`${Config.apiURL}/donvivanchuyen/status/${id}`, {
      status: newStatus,
    });
    fetchAgencies();
  };

  return (
    <Box p={4}>
      <Typography variant="h4" gutterBottom>
        Quản lý Đơn Vị Vận Chuyển
      </Typography>
      <Button
        variant="contained"
        color="primary"
        onClick={() => {
          setOpen(true);
          setForm({});
          setEditingId(null);
        }}
      >
        Thêm mới
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {editingId ? "Cập nhật" : "Thêm mới"} Đơn vị vận chuyển
        </DialogTitle>
        <DialogContent dividers>
          <TextField
            margin="dense"
            label="Tên công ty"
            fullWidth
            value={form.companyName || ""}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Email"
            fullWidth
            value={form.email || ""}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Số điện thoại"
            fullWidth
            value={form.phoneNumber || ""}
            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Địa chỉ"
            fullWidth
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Mật khẩu"
            type="password"
            fullWidth
            value={form.matKhau || ""}
            onChange={(e) => setForm({ ...form, matKhau: e.target.value })}
            placeholder={editingId ? "Để trống nếu không đổi" : ""}
          />
          <TextField
            margin="dense"
            label="HĐ bắt đầu"
            type="date"
            InputLabelProps={{ shrink: true }}
            fullWidth
            value={form.thoiGianHopDongBatDau || ""}
            onChange={(e) =>
              setForm({ ...form, thoiGianHopDongBatDau: e.target.value })
            }
          />
          <TextField
            margin="dense"
            label="HĐ kết thúc"
            type="date"
            InputLabelProps={{ shrink: true }}
            fullWidth
            value={form.thoiGianHopDongKetThuc || ""}
            onChange={(e) =>
              setForm({ ...form, thoiGianHopDongKetThuc: e.target.value })
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} color="secondary">
            Hủy
          </Button>
          <Button onClick={handleSubmit} color="primary">
            {editingId ? "Cập nhật" : "Thêm"}
          </Button>
        </DialogActions>
      </Dialog>

      <TableContainer component={Paper} sx={{ marginTop: 4 }}>
        <Table>
         <TableHead>
  <TableRow>
    <TableCell>Tên công ty</TableCell>
    <TableCell>Email</TableCell>
    <TableCell>SĐT</TableCell>
    <TableCell>Địa chỉ</TableCell>
    <TableCell>HĐ bắt đầu</TableCell> 
    <TableCell>HĐ kết thúc</TableCell> 
    <TableCell>Khóa</TableCell>
    <TableCell>Hành động</TableCell>
  </TableRow>
</TableHead>

          <TableBody>
  {agencies.map((agency) => {
    const formatDate = (dateString?: string) => {
      if (!dateString) return "Chưa có";
      return new Date(dateString).toLocaleDateString("vi-VN");
    };

    return (
      <TableRow
        key={agency._id}
        sx={{ opacity: agency.isLocked ? 0.5 : 1 }}
      >
        <TableCell>
          {agency.companyName} {agency.isLocked ? "(Đã khóa)" : ""}
        </TableCell>
        <TableCell>{agency.email}</TableCell>
        <TableCell>{agency.phoneNumber}</TableCell>
        <TableCell>{agency.address}</TableCell>
        <TableCell>{formatDate(agency.thoiGianHopDongBatDau)}</TableCell> {/* ✅ Thêm */}
        <TableCell>{formatDate(agency.thoiGianHopDongKetThuc)}</TableCell> {/* ✅ Thêm */}
        <TableCell>
          {agency.isLocked ? "Đã khóa" : "Hoạt động"}
        </TableCell>
        <TableCell>
          <IconButton
            color="primary"
            onClick={() => {
              const toDateInput = (d?: string) =>
                d ? new Date(d).toISOString().split("T")[0] : "";
              setForm({
                ...agency,
                thoiGianHopDongBatDau: toDateInput(agency.thoiGianHopDongBatDau),
                thoiGianHopDongKetThuc: toDateInput(agency.thoiGianHopDongKetThuc),
              });
              setEditingId(agency._id);
              setOpen(true);
            }}
          >
            <Edit />
          </IconButton>
          <IconButton color="error" onClick={() => handleDelete(agency._id)}>
            <Delete />
          </IconButton>
        </TableCell>
      </TableRow>
    );
  })}
</TableBody>

        </Table>
      </TableContainer>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
};

export default DonViVanChuyenManagement;
