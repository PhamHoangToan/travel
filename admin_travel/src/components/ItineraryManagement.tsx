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
} from "@mui/material";
import { Delete, Edit } from "@mui/icons-material";
import { Config } from "../config";
import { LockIcon, LockOpenIcon } from "lucide-react";

interface LichTrinh {
  _id: string;
  cabinId: string;
  yachtId: string;
  title: string;
  description?: string;
  departurePort: string;
  destinationPort: string;
  startDate: string;
  endDate: string;
  status: "Scheduled" | "Ongoing" | "Completed" | "Cancelled";
  pricePerPerson: number;
  maxGuests?: number;
  createdAt: string;
  updatedAt: string;
  isLocked?: boolean;
}

interface Cabin {
  _id: string;
  name: string;
}

interface DuThuyen {
  _id: string;
  tenDuThuyen: string;
}

const API_BASE_URL = "http://172.20.10.2:3001";

const ItineraryManagement: React.FC = () => {
  const [itineraries, setItineraries] = useState<LichTrinh[]>([]);
  const [formData, setFormData] = useState<Partial<LichTrinh> | null>(null);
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
  const [cabinList, setCabinList] = useState<Cabin[]>([]);
  const [yachtList, setYachtList] = useState<DuThuyen[]>([]);

  useEffect(() => {
    if (isDialogOpen) {
      const fetchCabins = async () => {
        try {
          const response = await fetch(`${Config.apiCabins}`);
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          const data: Cabin[] = await response.json();
          console.log("Fetched cabins:", data);
          setCabinList(data);
        } catch (error) {
          console.error("Error fetching cabins:", error);
          setSnackbar({ open: true, message: "Lỗi khi tải danh sách cabin", severity: "error" });
        }
      };

      const fetchYachts = async () => {
        try {
          const response = await fetch(`${Config.apiYachts}`);
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          const data: DuThuyen[] = await response.json();
          console.log("Fetched yachts:", data);
          setYachtList(data);
        } catch (error) {
          console.error("Error fetching yachts:", error);
          setSnackbar({ open: true, message: "Lỗi khi tải danh sách du thuyền", severity: "error" });
        }
      };

      fetchCabins();
      fetchYachts();
    }
  }, [isDialogOpen]);

  useEffect(() => {
    console.log("Component mounted, fetching itineraries...");
    fetchItineraries();
  }, []);

  const validateForm = (): boolean => {
    if (!formData) {
      setErrors({ form: "Dữ liệu biểu mẫu không hợp lệ" });
      return false;
    }
    const newErrors: Record<string, string> = {};

    const objectIdRegex = /^[0-9a-fA-F]{24}$/;
    if (!formData.cabinId || !objectIdRegex.test(formData.cabinId))
      newErrors.cabinId = "Cabin không hợp lệ";
    if (!formData.yachtId || !objectIdRegex.test(formData.yachtId))
      newErrors.yachtId = "Du thuyền không hợp lệ";

    if (!formData.title?.trim()) newErrors.title = "Tiêu đề là bắt buộc";
    if (!formData.departurePort?.trim()) newErrors.departurePort = "Cảng khởi hành là bắt buộc";
    if (!formData.destinationPort?.trim()) newErrors.destinationPort = "Cảng đích là bắt buộc";

    if (!formData.startDate || isNaN(new Date(formData.startDate).getTime()))
      newErrors.startDate = "Ngày bắt đầu không hợp lệ";
    if (!formData.endDate || isNaN(new Date(formData.endDate).getTime()))
      newErrors.endDate = "Ngày kết thúc không hợp lệ";

    if (formData.pricePerPerson === undefined || formData.pricePerPerson === null)
      newErrors.pricePerPerson = "Giá mỗi người là bắt buộc";
    else if (formData.pricePerPerson < 0) newErrors.pricePerPerson = "Giá không được âm";

    if (formData.maxGuests !== undefined && formData.maxGuests < 1)
      newErrors.maxGuests = "Số khách tối đa phải lớn hơn 0";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleToggleLock = async (id: string, newStatus: boolean) => {
  try {
    const response = await fetch(`${Config.apiItinerarys}/${id}/lock`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isLocked: newStatus }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Lỗi khi cập nhật trạng thái khóa");
    }

    // Cập nhật lại danh sách lịch trình sau khi thay đổi
    await fetchItineraries();

    setSnackbar({
      open: true,
      message: newStatus ? "Lịch trình đã bị khóa và hủy" : "Lịch trình đã được mở khóa",
      severity: "success",
    });
  } catch (error: any) {
    console.error("Toggle lock error:", error);
    setSnackbar({
      open: true,
      message: error.message || "Lỗi không xác định khi thay đổi trạng thái khóa",
      severity: "error",
    });
  }
};


  const fetchItineraries = useCallback(async () => {
    try {
      console.log("Fetching itineraries from:", `${Config.apiItinerarys}`);
      const response = await fetch(`${Config.apiItinerarys}`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data: LichTrinh[] = await response.json();
      console.log("Fetched itineraries data:", data);
      setItineraries(data);
    } catch (error) {
      console.error("Error fetching itineraries:", error);
      setSnackbar({ open: true, message: "Lỗi khi tải dữ liệu lịch trình", severity: "error" });
    }
  }, []);

  const handleSave = async () => {
    if (!formData || !validateForm()) {
      setSnackbar({ open: true, message: "Vui lòng điền đầy đủ thông tin hợp lệ", severity: "error" });
      return;
    }

    try {
      const payload = {
        cabinId: formData.cabinId,
        yachtId: formData.yachtId,
        title: formData.title,
        description: formData.description || undefined,
        departurePort: formData.departurePort,
        destinationPort: formData.destinationPort,
        startDate: formData.startDate,
        endDate: formData.endDate,
        status: formData.status || "Scheduled",
        pricePerPerson: Number(formData.pricePerPerson),
        maxGuests: formData.maxGuests ? Number(formData.maxGuests) : undefined,
      };

      console.log("Sending payload:", payload); // Debug

      const method = formData._id ? "PUT" : "POST";
      const url = formData._id ? `${Config.apiItinerarys}/${formData._id}` : `${Config.apiItinerarys}`;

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
      fetchItineraries();
      setDialogOpen(false);
      setSnackbar({
        open: true,
        message: formData._id ? "Cập nhật thành công!" : "Thêm lịch trình thành công!",
        severity: "success",
      });
    } catch (error) {
      console.error("Error saving itinerary:", error);
      setSnackbar({ open: true, message: "Lỗi khi lưu dữ liệu", severity: "error" });
    }
  };

  const handleDelete = async (_id: string) => {
    if (!_id) return;

    try {
      const response = await fetch(`${Config.apiItinerarys}/${_id}`, { method: "DELETE" });
      if (!response.ok) {
        const contentType = response.headers.get("content-type");
        let errorMessage = "Có lỗi xảy ra khi xóa!";
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          errorMessage = errorData.message || `HTTP error! status: ${response.status}`;
        }
        setSnackbar({ open: true, message: errorMessage, severity: "error" });
        return;
      }

      fetchItineraries();
      setSnackbar({ open: true, message: "Xóa thành công!", severity: "success" });
    } catch (error) {
      console.error("Error deleting itinerary:", error);
      setSnackbar({ open: true, message: "Lỗi khi xóa dữ liệu", severity: "error" });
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
        Quản lý lịch trình
      </Typography>

      <Box display="flex" justifyContent="flex-end" mb={2}>
        <Button
          variant="contained"
          sx={{ borderRadius: 2, fontWeight: 600 }}
          onClick={() => {
            setFormData({
              cabinId: "",
              yachtId: "",
              title: "",
              description: "",
              departurePort: "",
              destinationPort: "",
              startDate: "",
              endDate: "",
              status: "Scheduled",
              pricePerPerson: 0,
              maxGuests: 1,
            });
            setErrors({});
            setDialogOpen(true);
          }}
        >
          + Thêm lịch trình
        </Button>
      </Box>

      <Paper elevation={3} sx={{ borderRadius: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#1976d2" }}>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Tiêu đề</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Cảng khởi hành</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Cảng đích</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Ngày bắt đầu</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Ngày kết thúc</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Trạng thái</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Giá mỗi người</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Số khách tối đa</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold", textAlign: "center" }}>
                  Hành động
                </TableCell>
              </TableRow>
            </TableHead>
           <TableBody>
  {itineraries.map((itinerary) => (
    <TableRow key={itinerary._id} hover sx={{ opacity: itinerary.isLocked ? 0.5 : 1 }}>
      <TableCell>
        {itinerary.title} {itinerary.isLocked ? "(Đã khóa)" : ""}
      </TableCell>
      <TableCell>{itinerary.departurePort}</TableCell>
      <TableCell>{itinerary.destinationPort}</TableCell>
      <TableCell>{formatDateTime(itinerary.startDate)}</TableCell>
      <TableCell>{formatDateTime(itinerary.endDate)}</TableCell>
      <TableCell>
        <Chip
          label={itinerary.status}
          color={
            itinerary.status === "Scheduled"
              ? "primary"
              : itinerary.status === "Ongoing"
              ? "success"
              : itinerary.status === "Completed"
              ? "default"
              : "error"
          }
          size="small"
        />
      </TableCell>
      <TableCell>{formatCurrency(itinerary.pricePerPerson)} VND</TableCell>
      <TableCell>{itinerary.maxGuests || "Không giới hạn"}</TableCell>
      <TableCell align="center">
        <IconButton
          color={itinerary.isLocked ? "success" : "warning"}
          onClick={() => handleToggleLock(itinerary._id, !itinerary.isLocked)}
        >
          {itinerary.isLocked ? <LockOpenIcon /> : <LockIcon />}
        </IconButton>
        <IconButton
          color="primary"
          onClick={() => {
            setFormData(itinerary);
            setErrors({});
            setDialogOpen(true);
          }}
          disabled={itinerary.isLocked}
        >
          <Edit />
        </IconButton>
      </TableCell>
    </TableRow>
  ))}
</TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={isDialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="md">
        <DialogTitle textAlign="center" fontWeight={600}>
          {formData?._id ? "Cập nhật lịch trình" : "Thêm lịch trình"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 2 }}>
          <Box display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={2}>
            <FormControl fullWidth margin="normal" error={!!errors.cabinId} required>
              <InputLabel id="cabin-label">Cabin</InputLabel>
              <Select
                labelId="cabin-label"
                value={formData?.cabinId || ""}
                onChange={(e) => {
                  console.log("Selected cabinId:", e.target.value);
                  setFormData((prev) => ({ ...prev, cabinId: e.target.value as string }));
                }}
                label="Cabin"
              >
                <MenuItem value="">
                  <em>Chọn cabin</em>
                </MenuItem>
                {cabinList.map((cabin) => (
                  <MenuItem key={cabin._id} value={cabin._id}>
                    {cabin.name}
                  </MenuItem>
                ))}
              </Select>
              {!!errors.cabinId && (
                <Typography variant="caption" color="error">
                  {errors.cabinId}
                </Typography>
              )}
            </FormControl>
            <FormControl fullWidth margin="normal" error={!!errors.yachtId} required>
              <InputLabel id="yacht-label">Du thuyền</InputLabel>
              <Select
                labelId="yacht-label"
                value={formData?.yachtId || ""}
                onChange={(e) => {
                  console.log("Selected yachtId:", e.target.value);
                  setFormData((prev) => ({ ...prev, yachtId: e.target.value as string }));
                }}
                label="Du thuyền"
              >
                <MenuItem value="">
                  <em>Chọn du thuyền</em>
                </MenuItem>
                {yachtList.map((yacht) => (
                  <MenuItem key={yacht._id} value={yacht._id}>
                    {yacht.tenDuThuyen}
                  </MenuItem>
                ))}
              </Select>
              {!!errors.yachtId && (
                <Typography variant="caption" color="error">
                  {errors.yachtId}
                </Typography>
              )}
            </FormControl>
            <TextField
              label="Tiêu đề"
              value={formData?.title || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.title}
              helperText={errors.title}
              required
            />
            <TextField
              label="Cảng khởi hành"
              value={formData?.departurePort || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, departurePort: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.departurePort}
              helperText={errors.departurePort}
              required
            />
            <TextField
              label="Cảng đích"
              value={formData?.destinationPort || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, destinationPort: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.destinationPort}
              helperText={errors.destinationPort}
              required
            />
            <TextField
              label="Ngày bắt đầu"
              type="datetime-local"
              InputLabelProps={{ shrink: true }}
              value={formData?.startDate ? formData.startDate.slice(0, 16) : ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, startDate: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.startDate}
              helperText={errors.startDate}
              required
            />
            <TextField
              label="Ngày kết thúc"
              type="datetime-local"
              InputLabelProps={{ shrink: true }}
              value={formData?.endDate ? formData.endDate.slice(0, 16) : ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, endDate: e.target.value }))
              }
              fullWidth
              margin="normal"
              error={!!errors.endDate}
              helperText={errors.endDate}
              required
            />
            <TextField
              label="Trạng thái"
              select
              SelectProps={{ native: true }}
              value={formData?.status || "Scheduled"}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, status: e.target.value as LichTrinh["status"] }))
              }
              fullWidth
              margin="normal"
            >
              <option value="Scheduled">Đã lên lịch</option>
              <option value="Ongoing">Đang diễn ra</option>
              <option value="Completed">Hoàn thành</option>
              <option value="Cancelled">Đã hủy</option>
            </TextField>
            <TextField
              label="Giá mỗi người"
              type="number"
              value={formData?.pricePerPerson || 0}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, pricePerPerson: Number(e.target.value) }))
              }
              fullWidth
              margin="normal"
              error={!!errors.pricePerPerson}
              helperText={errors.pricePerPerson}
              inputProps={{ min: 0 }}
              required
            />
            <TextField
              label="Số khách tối đa"
              type="number"
              value={formData?.maxGuests || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev) => ({ ...prev, maxGuests: Number(e.target.value) }))
              }
              fullWidth
              margin="normal"
              error={!!errors.maxGuests}
              helperText={errors.maxGuests}
              inputProps={{ min: 1 }}
            />
          </Box>

          <TextField
            label="Mô tả"
            multiline
            rows={4}
            value={formData?.description || ""}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev) => ({ ...prev, description: e.target.value }))
            }
            fullWidth
            margin="normal"
          />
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

export default ItineraryManagement;