import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
} from "@mui/material";
import { Edit, Delete } from "@mui/icons-material";

// Define the Airline type
interface   Airline {
  _id: string;
  email: string;
  password: string;
  tenHHk: string;
  diaChi: string;
  sdt: string;
  website: string;
  adminHHK: string;
}

const AirlineManagement: React.FC = () => {
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    _id: "",
    email: "",
    password: "",
    tenHHk: "",
    diaChi: "",
    sdt: "",
    website: "",
    adminHHK: "",
  });
  const [editingAirline, setEditingAirline] = useState<Airline | null>(null);

  // Fetch airlines from the backend
  const fetchAirlines = async () => {
    try {
      const response = await fetch("http://172.20.10.2:8080/api/hanghangkhong");
      if (!response.ok) throw new Error("Failed to fetch airlines");
      const data = await response.json();

      console.log("Fetched airlines:", data); // Kiểm tra log
      setAirlines(data); // Đảm bảo đúng định dạng
    } catch (error) {
      console.error("Error fetching Airlines:", error);
      alert("Có lỗi khi tải danh sách hãng hàng không.");
    }
  };
  
  

  // Open the dialog for adding or editing an airline
  const handleOpen = (airline?: Airline) => {
    setEditingAirline(airline || null);
    setFormData({
      _id: airline?._id || "",
      email: airline?.email || "",
      password: airline?.password || "defaultPassword",
      tenHHk: airline?.tenHHk || "",
      diaChi: airline?.diaChi || "",
      sdt: airline?.sdt || "",
      website: airline?.website || "",
      adminHHK: airline?.adminHHK || "",
    });
    setOpen(true);
  };

  // Close the dialog
  const handleClose = () => setOpen(false);

  // Add a new airline
  const addAirline = async (newAirline: Airline) => {
    if (!validateForm()) return;

    try {
      const response = await fetch("http://172.20.10.2:8080/api/hanghangkhong", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAirline),
      });

      if (response.ok) {
        fetchAirlines();
        alert("Hãng hàng không đã được thêm thành công.");
      } else {
        throw new Error("Failed to add airline.");
      }
    } catch (error) {
      console.error("Error adding Airline:", error);
      alert("Có lỗi xảy ra khi thêm hãng hàng không.");
    }
    handleClose();
  };

  // Update an existing airline
  const isValidObjectId = (_id: string) => {
    return /^[a-fA-F0-9]{24}$/.test(_id);
  };
  
  const updateAirline = async (updatedAirline: Airline) => {
    if (!validateForm()) return;
  
    const { _id } = updatedAirline;
  
    // Kiểm tra ID hợp lệ trước khi gửi
    if (!isValidObjectId(_id)) {
      alert("ID không hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }
  
    try {
      const response = await fetch(
        `http://172.20.10.2:8080/api/hanghangkhong/${_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedAirline),
        }
      );
  
      if (response.ok) {
        console.log("Update response:", await response.json());
        fetchAirlines();
        alert("Hãng hàng không đã được cập nhật thành công.");
      } else {
        const errorText = await response.text();
        console.error("Failed to update airline:", errorText);
        alert(`Có lỗi khi cập nhật: ${errorText}`);
      }
    } catch (error) {
      console.error("Error updating Airline:", error);
      alert("Có lỗi xảy ra khi cập nhật hãng hàng không.");
    }
    handleClose();
  };
  
  const deleteAirline = async (_id: string) => {
    if (!window.confirm("Bạn có chắc muốn xóa hãng hàng không này?")) return;
  
    if (!isValidObjectId(_id)) {
      alert("ID không hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }
  
    try {
      const response = await fetch(
        `http://172.20.10.2:8080/api/hanghangkhong/${_id}`,
        {
          method: "DELETE",
        }
      );
  
      if (response.ok) {
        console.log("Delete response:", await response.json());
        fetchAirlines();
        alert("Hãng hàng không đã được xóa.");
      } else {
        const errorText = await response.text();
        console.error("Failed to delete airline:", errorText);
        alert(`Có lỗi khi xóa: ${errorText}`);
      }
    } catch (error) {
      console.error("Error deleting Airline:", error);
      alert("Có lỗi xảy ra khi xóa hãng hàng không.");
    }
  };
  

  // Validate form data
  const validateForm = (): boolean => {
    const {  email, tenHHk, diaChi, sdt } = formData;
    if ( !email || !tenHHk || !diaChi || !sdt) {
      alert("Vui lòng điền đầy đủ thông tin bắt buộc.");
      return false;
    }
    return true;
  };

  // Fetch airlines on component mount
  useEffect(() => {
    fetchAirlines();
  }, []);

  return (
    
    <div>
      
      <Button variant="contained" color="primary" onClick={() => handleOpen()}>
        Thêm Hãng Hàng Không
      </Button>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell >ID</TableCell>
            <TableCell>Tên Hãng</TableCell>
            <TableCell>Địa Chỉ</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Số Điện Thoại</TableCell>
            <TableCell>Website</TableCell>
            <TableCell>Admin</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        
        <TableBody>
       
  {airlines.length > 0 ? (
    airlines.map((airline) => (
      
      <TableRow
        key={airline._id}
        style={{
          backgroundColor: "#f9f9f9",
          color: "#000000",
          borderBottom: "1px solid #ddd",
        }}
      >
        <TableCell>{airline._id}</TableCell>
        <TableCell>{airline.tenHHk}</TableCell>
        <TableCell>{airline.diaChi}</TableCell>
        <TableCell>{airline.email}</TableCell>
        <TableCell>{airline.sdt}</TableCell>
        <TableCell>{airline.website}</TableCell>
        <TableCell>{airline.adminHHK}</TableCell>
        <TableCell>
          <IconButton color="primary" onClick={() => handleOpen(airline)}>
            <Edit />
          </IconButton>
          <IconButton color="secondary" onClick={() => deleteAirline(airline._id)}>
            <Delete />
          </IconButton>
        </TableCell>
      </TableRow>
    ))
  ) : (
    <TableRow>
      <TableCell colSpan={8} align="center" style={{ color: "#888" }}>
        Không có dữ liệu để hiển thị.
      </TableCell>
    </TableRow>
  )}
</TableBody>




      </Table>

      {/* Dialog to add/edit airline */}
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>{editingAirline ? "Sửa Hãng Hàng Không" : "Thêm Hãng Hàng Không"}</DialogTitle>
        <DialogContent>
          <TextField
            label="ID"
            fullWidth
            margin="dense"
            value={formData._id}
            onChange={(e) => setFormData({ ...formData, _id: e.target.value })}
            disabled={!!editingAirline}
          />
          <TextField
            label="Email"
            fullWidth
            margin="dense"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <TextField
            label="Password"
            fullWidth
            margin="dense"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          />
          <TextField
            label="Tên Hãng"
            fullWidth
            margin="dense"
            value={formData.tenHHk}
            onChange={(e) => setFormData({ ...formData, tenHHk: e.target.value })}
          />
          <TextField
            label="Địa Chỉ"
            fullWidth
            margin="dense"
            value={formData.diaChi}
            onChange={(e) => setFormData({ ...formData, diaChi: e.target.value })}
          />
          <TextField
            label="Số Điện Thoại"
            fullWidth
            margin="dense"
            value={formData.sdt}
            onChange={(e) => setFormData({ ...formData, sdt: e.target.value })}
          />
          <TextField
            label="Website"
            fullWidth
            margin="dense"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
          />
          <TextField
            label="Admin"
            fullWidth
            margin="dense"
            value={formData.adminHHK}
            onChange={(e) => setFormData({ ...formData, adminHHK: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary">
            Hủy
          </Button>
          <Button
            onClick={() => {
             editingAirline ? updateAirline(formData) : addAirline(formData);
            }}
            color="primary"
          >
            Lưu
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default AirlineManagement;
