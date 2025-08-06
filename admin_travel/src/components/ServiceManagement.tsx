import React, { useEffect, useState } from "react";
import { Config } from "../config";
import {
  TextField,
  Button,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import { Pencil, Plus, Trash2 } from "lucide-react";

interface Service {
  _id: string;
  tenDichVu: string;
  gia: number;
  moTa: string;
  hinhAnh: File | string;
  idPhong: string | { _id: string; tenPhong: string };
  idKhachSan: string | { _id: string; tenKS: string };
  isLocked?: boolean;
}

interface Room {
  _id: string;
  tenPhong: string;
}

interface Hotel {
  _id: string;
  tenKS: string;
}

const ServiceManagement: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [newService, setNewService] = useState<Service>({
    _id: "",
    tenDichVu: "",
    gia: 0,
    moTa: "",
    hinhAnh: "",
    idPhong: "",
    idKhachSan: "",
  });
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    fetchServices();
    fetchRooms();
    fetchHotels();
  }, []);

  const fetchServices = async () => {
    try {
      const res = await fetch(Config.apiDichVu);
      const responseData = await res.json();
      const data: Service[] = responseData.data || [];
      setServices(Array.isArray(data) ? data : []);
      console.log("Dịch vụ:", data);
    } catch (err) {
      console.error("Lỗi khi fetch dịch vụ:", err);
    }
  };
  const toggleLockStatus = async (service: Service) => {
    try {
      const res = await fetch(`${Config.apiDichVu}/${service._id}/lock`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isLocked: !service.isLocked }),
      });

      if (!res.ok) throw new Error("Thao tác thất bại");

      await fetchServices();
    } catch (err) {
      console.error("Lỗi khóa/mở dịch vụ:", err);
      alert("Không thể cập nhật trạng thái.");
    }
  };

  const fetchRooms = async () => {
    try {
      const res = await fetch(Config.apiphong);
      const data: Room[] = await res.json();
      setRooms(Array.isArray(data) ? data : []);
      console.log("Phòng:", data);
    } catch (err) {
      console.error("Lỗi khi fetch phòng:", err);
    }
  };

  const fetchHotels = async () => {
    try {
      const res = await fetch(Config.apikhachsan);
      const data: Hotel[] = await res.json();
      setHotels(Array.isArray(data) ? data : []);
      console.log("Khách sạn:", data);
    } catch (err) {
      console.error("Lỗi khi fetch khách sạn:", err);
    }
  };

  const resetForm = () => {
    setNewService({
      _id: "",
      tenDichVu: "",
      gia: 0,
      moTa: "",
      hinhAnh: "",
      idPhong: "",
      idKhachSan: "",
    });
    setSelectedImage(null);
    setPreviewImage(null);
    setEditingService(null);
    setIsFormVisible(false);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setNewService({ ...newService, hinhAnh: file });
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleFormChange = (field: string, value: any) => {
    setNewService({ ...newService, [field]: value });
  };

  const addService = async () => {
    try {
      const formData = new FormData();

      formData.append("tenDichVu", newService.tenDichVu);
      formData.append("gia", newService.gia.toString());
      formData.append("moTa", newService.moTa);

      const idPhong =
        typeof newService.idPhong === "object"
          ? newService.idPhong._id
          : newService.idPhong;

      const idKhachSan =
        typeof newService.idKhachSan === "object"
          ? newService.idKhachSan._id
          : newService.idKhachSan;

      formData.append("idPhong", idPhong);
      formData.append("idKhachSan", idKhachSan);

      if (selectedImage) {
        formData.append("hinhAnh", selectedImage);
      }

      // In ra FormData để debug
      formData.forEach((value, key) => {
        console.log(key, value);
      });

      const res = await fetch(Config.apiDichVu, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        fetchServices();
        resetForm();
        alert("Thêm dịch vụ thành công!");
      } else {
        alert("Lỗi khi thêm dịch vụ.");
      }
    } catch (err) {
      console.error("Lỗi thêm dịch vụ:", err);
      alert("Lỗi xảy ra khi thêm dịch vụ.");
    }
  };

  const updateService = async () => {
    try {
      const formData = new FormData();

      formData.append("tenDichVu", newService.tenDichVu);
      formData.append("gia", newService.gia.toString());
      formData.append("moTa", newService.moTa);

      const idPhong =
        typeof newService.idPhong === "object"
          ? newService.idPhong._id
          : newService.idPhong;

      const idKhachSan =
        typeof newService.idKhachSan === "object"
          ? newService.idKhachSan._id
          : newService.idKhachSan;

      formData.append("idPhong", idPhong);
      formData.append("idKhachSan", idKhachSan);

      if (selectedImage) {
        formData.append("hinhAnh", selectedImage);
      }

      const res = await fetch(`${Config.apiDichVu}/${newService._id}`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        fetchServices();
        resetForm();
        alert("Cập nhật dịch vụ thành công!");
      } else {
        alert("Cập nhật thất bại.");
      }
    } catch (err) {
      console.error("Lỗi cập nhật dịch vụ:", err);
      alert("Lỗi xảy ra khi cập nhật dịch vụ.");
    }
  };

  const deleteService = async (id: string) => {
    try {
      const res = await fetch(`${Config.apiDichVu}/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchServices();
        alert("Đã xoá dịch vụ.");
      } else {
        alert("Xoá thất bại.");
      }
    } catch (err) {
      console.error("Lỗi xoá dịch vụ:", err);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 p-6">
      <div className="max-w-6xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            🧳 Quản lý dịch vụ
          </h1>
          <button
            onClick={() => {
              resetForm();
              setIsFormVisible(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Thêm dịch vụ mới
          </button>
        </div>

        <TableContainer component={Paper} className="rounded-lg shadow">
          <Table>
            <TableHead className="bg-blue-600">
              <TableRow>
                <TableCell className="text-white">Tên dịch vụ</TableCell>
                <TableCell className="text-white">Giá</TableCell>
                <TableCell className="text-white">Mô tả</TableCell>
                <TableCell className="text-white">Phòng</TableCell>
                <TableCell className="text-white">Khách sạn</TableCell>
                <TableCell className="text-white text-center">
                  Hành động
                </TableCell>
              </TableRow>
            </TableHead>
           <TableBody>
  {services.map((service) => (
    <TableRow
      key={service._id}
      hover
      sx={{ opacity: service.isLocked ? 0.5 : 1 }}
    >
      <TableCell>
        {service.tenDichVu}{" "}
        {service.isLocked ? "(Đã khóa)" : ""}
      </TableCell>
      <TableCell>{service.gia.toLocaleString("vi-VN")} đ</TableCell>
      <TableCell>{service.moTa}</TableCell>
      <TableCell>
        {
          rooms.find((room) =>
            room._id ===
            (typeof service.idPhong === "object"
              ? service.idPhong._id
              : service.idPhong)
          )?.tenPhong || "Không tìm thấy"
        }
      </TableCell>
      <TableCell>
        {
          hotels.find((hotel) =>
            hotel._id ===
            (typeof service.idKhachSan === "object"
              ? service.idKhachSan._id
              : service.idKhachSan)
          )?.tenKS || "Không tìm thấy"
        }
      </TableCell>
      <TableCell className="text-center space-x-2">
        <button
          onClick={() => {
            setEditingService(service);
            setNewService({ ...service });
            setPreviewImage(
              typeof service.hinhAnh === "string"
                ? `${Config.apiURLIMG}/${service.hinhAnh}`
                : null
            );
            setIsFormVisible(true);
          }}
          className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={() => toggleLockStatus(service)}
          className={`px-4 py-2 rounded-lg text-white ${
            service.isLocked ? "bg-green-600 hover:bg-green-700" : "bg-gray-600 hover:bg-gray-700"
          }`}
        >
          {service.isLocked ? "Mở khóa" : "Khóa"}
        </button>
      </TableCell>
    </TableRow>
  ))}
</TableBody>

          </Table>
        </TableContainer>

        {isFormVisible && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">
              Thông tin dịch vụ
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editingService) {
                  updateService();
                } else {
                  addService();
                }
              }}
            >
              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label htmlFor="tenDichVu">Tên dịch vụ</label>
                  <TextField
                    id="tenDichVu"
                    value={newService.tenDichVu}
                    onChange={(e) =>
                      handleFormChange("tenDichVu", e.target.value)
                    }
                    fullWidth
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="gia">Giá</label>
                  <TextField
                    id="gia"
                    value={newService.gia}
                    onChange={(e) =>
                      handleFormChange("gia", Number(e.target.value))
                    }
                    fullWidth
                    type="number"
                  />
                </div>

                <div className="flex flex-col gap-2 col-span-2">
                  <label htmlFor="moTa">Mô tả</label>
                  <TextField
                    id="moTa"
                    value={newService.moTa}
                    onChange={(e) => handleFormChange("moTa", e.target.value)}
                    fullWidth
                    multiline
                    rows={4}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <FormControl fullWidth>
                    <InputLabel>Phòng</InputLabel>
                    <Select
                      id="idPhong"
                      value={newService.idPhong}
                      onChange={(e) =>
                        handleFormChange("idPhong", e.target.value)
                      }
                    >
                      {rooms.map((room) => (
                        <MenuItem key={room._id} value={room._id}>
                          {room.tenPhong}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </div>

                <div className="flex flex-col gap-2">
                  <FormControl fullWidth>
                    <InputLabel>Khách sạn</InputLabel>
                    <Select
                      id="idKhachSan"
                      value={newService.idKhachSan}
                      onChange={(e) =>
                        handleFormChange("idKhachSan", e.target.value)
                      }
                    >
                      {hotels.map((hotel) => (
                        <MenuItem key={hotel._id} value={hotel._id}>
                          {hotel.tenKS}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="hinhAnh">Hình ảnh</label>
                  <input
                    type="file"
                    id="hinhAnh"
                    onChange={handleImageChange}
                    className="border p-2 rounded"
                  />
                  {previewImage && (
                    <div className="mt-2">
                      <img
                        src={previewImage}
                        alt="Preview"
                        className="h-32 object-cover rounded"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <Button
                  variant="contained"
                  color="primary"
                  type="submit"
                  fullWidth
                >
                  {editingService ? "Cập nhật dịch vụ" : "Thêm dịch vụ"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceManagement;
