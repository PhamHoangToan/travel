import React, { useEffect, useState } from "react";
import { Config } from "../config";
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
} from "@mui/material";
import { Pencil, Plus, Trash2 } from "lucide-react";

interface RoomType {
  _id: string;
  tenLp: string;
}

interface Hotel {
  _id: string;
  tenKS: string;
}

interface Phong {
  _id: string;
  tenPhong: string;
  gia: number;
  capacity: number;
  soLuongPhong: number;
  mayLanh: boolean;
  wifi: boolean;
  idLp: string | RoomType;
  hinhAnhPhong: File | string;
  idks: string | Hotel;
  availableDates?: Date[];
  isLocked?: boolean;
}

const RoomTypeManagement: React.FC = () => {
  const [rooms, setRooms] = useState<Phong[]>([]);
  const [newRoom, setNewRoom] = useState<Phong>({
    _id: "",
    tenPhong: "",
    gia: 0,
    capacity: 1,
    soLuongPhong: 0,
    mayLanh: false,
    wifi: false,
    idLp: "",
    hinhAnhPhong: "",
    idks: "",
    availableDates: [],
  });
  const [editingRoom, setEditingRoom] = useState<Phong | null>(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);

  useEffect(() => {
    fetchRooms();
    fetchHotels();
    fetchRoomTypes();
  }, []);

  const fetchRoomTypes = async () => {
    try {
      const response = await fetch(Config.apiLoaiphong);
      const data = await response.json();
      setRoomTypes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

 const fetchHotels = async () => {
  try {
    const token = localStorage.getItem("token"); // Hoặc lấy từ nơi bạn lưu token

    const response = await fetch(Config.apikhachsan, {
      headers: {
        Authorization: `Bearer ${token}`, // 👈 Gửi token trong header
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    setHotels(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error("Lỗi khi fetch khách sạn:", err);
  }
};


  const fetchRooms = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");

      const res = await fetch(Config.apiphong, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Lỗi khi lấy danh sách phòng.");
      }

      const data: Phong[] = await res.json();
      setRooms(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("❌ Lỗi khi fetch phòng:", err.message);
    }
  };

  const resetForm = () => {
    setNewRoom({
      _id: "",
      tenPhong: "",
      gia: 0,
      soLuongPhong: 0,
      capacity: 1,
      mayLanh: false,
      wifi: false,
      idLp: "",
      hinhAnhPhong: "",
      idks: "",
      availableDates: [],
    });
    setSelectedImage(null);
    setPreviewImage(null);
    setEditingRoom(null);
    setIsFormVisible(false);
  };

  const toggleRoomLockStatus = async (room: Phong) => {
    try {
      const response = await fetch(`${Config.apiphong}/${room._id}/lock`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isLocked: !room.isLocked }),
      });

      if (!response.ok) throw new Error("Cập nhật trạng thái phòng thất bại");

      await fetchRooms();
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái khóa phòng:", error);
      alert("Không thể cập nhật trạng thái phòng.");
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setNewRoom({ ...newRoom, hinhAnhPhong: file });
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleFormChange = (field: string, value: any) => {
    setNewRoom({ ...newRoom, [field]: value });
  };

  const addRoom = async () => {
    try {
      const formData = new FormData();
      formData.append("tenPhong", newRoom.tenPhong);
      formData.append("gia", newRoom.gia.toString());
      formData.append("soLuongPhong", newRoom.soLuongPhong.toString());
      formData.append("capacity", newRoom.capacity.toString());
      if (newRoom.availableDates?.length) {
        formData.append("availableDates", JSON.stringify(newRoom.availableDates));
      }
      formData.append("mayLanh", newRoom.mayLanh ? "true" : "false");
      formData.append("wifi", newRoom.wifi ? "true" : "false");
      formData.append(
        "idLp",
        typeof newRoom.idLp === "string" ? newRoom.idLp : newRoom.idLp._id
      );
      formData.append(
        "idks",
        typeof newRoom.idks === "string" ? newRoom.idks : newRoom.idks._id
      );
      if (selectedImage) {
        formData.append("hinhAnhPhong", selectedImage);
      }

      const res = await fetch(Config.apiphong, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        fetchRooms();
        resetForm();
        alert("Thêm phòng thành công!");
      } else {
        alert("Lỗi khi thêm phòng.");
      }
    } catch (err) {
      console.error("Lỗi thêm phòng:", err);
      alert("Lỗi xảy ra khi thêm phòng.");
    }
  };

  const updateRoom = async () => {
    try {
      const formData = new FormData();
      formData.append("tenPhong", newRoom.tenPhong);
      formData.append("gia", newRoom.gia.toString());
      formData.append("soLuongPhong", newRoom.soLuongPhong.toString());
      formData.append("capacity", newRoom.capacity.toString());
      if (newRoom.availableDates?.length) {
        formData.append("availableDates", JSON.stringify(newRoom.availableDates));
      }
      formData.append("mayLanh", newRoom.mayLanh ? "true" : "false");
      formData.append("wifi", newRoom.wifi ? "true" : "false");
      formData.append(
        "idLp",
        typeof newRoom.idLp === "string" ? newRoom.idLp : newRoom.idLp._id
      );
      formData.append(
        "idks",
        typeof newRoom.idks === "string" ? newRoom.idks : newRoom.idks._id
      );
      if (selectedImage) {
        formData.append("hinhAnhPhong", selectedImage);
      }

      const res = await fetch(`${Config.apiphong}/${newRoom._id}`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        fetchRooms();
        resetForm();
        alert("Cập nhật phòng thành công!");
      } else {
        alert("Cập nhật thất bại.");
      }
    } catch (err) {
      console.error("Lỗi cập nhật:", err);
      alert("Lỗi xảy ra khi cập nhật phòng.");
    }
  };

  const deleteRoom = async (id: string) => {
    try {
      const res = await fetch(`${Config.apiphong}/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchRooms();
        alert("Đã xoá phòng.");
      } else {
        alert("Xoá thất bại.");
      }
    } catch (err) {
      console.error("Lỗi xoá:", err);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 p-6">
      <div className="max-w-6xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            🛏️ Quản lý phòng
          </h1>
          <button
            onClick={() => {
              resetForm();
              setIsFormVisible(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Thêm phòng mới
          </button>
        </div>

        <TableContainer component={Paper} className="rounded-lg shadow">
          <Table>
            <TableHead className="bg-blue-600">
              <TableRow>
                <TableCell className="text-white">Tên phòng</TableCell>
                <TableCell className="text-white">Giá</TableCell>
                <TableCell className="text-white">Số lượng</TableCell>
                <TableCell className="text-white">Máy lạnh</TableCell>
                <TableCell className="text-white">Wifi</TableCell>
                <TableCell className="text-white">Loại phòng</TableCell>
                <TableCell className="text-white">Khách sạn</TableCell>
                <TableCell className="text-white text-center">
                  Hành động
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rooms.map((room) => (
                <TableRow
                  key={room._id}
                  hover
                  sx={{
                    opacity: room.isLocked ? 0.5 : 1,
                    backgroundColor: room.isLocked ? "#f5f5f5" : "inherit",
                  }}
                >
                  <TableCell>
                    {room.tenPhong} {room.isLocked ? "(Đã khóa)" : ""}
                  </TableCell>
                  <TableCell>{room.gia.toLocaleString("vi-VN")} đ</TableCell>
                  <TableCell>{room.soLuongPhong}</TableCell>
                  <TableCell>{room.mayLanh ? "Có" : "Không"}</TableCell>
                  <TableCell>{room.wifi ? "Có" : "Không"}</TableCell>
                  <TableCell>
                    {typeof room.idLp === "string"
                      ? room.idLp
                      : room.idLp?.tenLp}
                  </TableCell>
                  <TableCell>
                    {typeof room.idks === "string"
                      ? room.idks
                      : room.idks?.tenKS}
                  </TableCell>
                  <TableCell className="text-center space-x-2">
                    <button
                      onClick={() => {
                        setEditingRoom(room);
                        setNewRoom({ ...room });
                        setPreviewImage(
                          typeof room.hinhAnhPhong === "string"
                            ? `${Config.apiURL}/${room.hinhAnhPhong}`
                            : null
                        );
                        setIsFormVisible(true);
                      }}
                      className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                    >
                      <Pencil className="w-4 h-4 inline" /> Sửa
                    </button>
                    <button
                      onClick={() => toggleRoomLockStatus(room)}
                      className={`px-3 py-1 rounded text-white ${
                        room.isLocked
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-gray-600 hover:bg-gray-700"
                      }`}
                    >
                      {room.isLocked ? "Mở khóa" : "Khóa"}
                    </button>
                    
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {isFormVisible && (
          <div className="mt-8 bg-gray-50 p-6 rounded-xl shadow">
            <h2 className="text-xl font-bold mb-4 text-center">
              {editingRoom ? "Cập nhật phòng" : "Thêm phòng mới"}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                editingRoom ? updateRoom() : addRoom();
              }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <TextField
                label="Tên phòng"
                value={newRoom.tenPhong}
                onChange={(e) => handleFormChange("tenPhong", e.target.value)}
                fullWidth
              />
              <TextField
                label="Giá"
                type="number"
                value={newRoom.gia}
                onChange={(e) =>
                  handleFormChange("gia", Number(e.target.value))
                }
                fullWidth
              />
              <TextField
                label="Số lượng phòng"
                type="number"
                value={newRoom.soLuongPhong}
                onChange={(e) =>
                  handleFormChange("soLuongPhong", Number(e.target.value))
                }
                fullWidth
              />
              <TextField
                label="Sức chứa"
                type="number"
                value={newRoom.capacity}
                onChange={(e) =>
                  handleFormChange("capacity", Number(e.target.value))
                }
                fullWidth
              />
              <div>
                <label className="block font-medium">Loại phòng</label>
                <select
                  value={
                    typeof newRoom.idLp === "string"
                      ? newRoom.idLp
                      : newRoom.idLp?._id || ""
                  }
                  onChange={(e) => handleFormChange("idLp", e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  <option value="">-- Chọn loại phòng --</option>
                  {roomTypes.map((lp) => (
                    <option key={lp._id} value={lp._id}>
                      {lp.tenLp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium">Khách sạn</label>
                <select
                  value={
                    typeof newRoom.idks === "string"
                      ? newRoom.idks
                      : newRoom.idks?._id || ""
                  }
                  onChange={(e) => handleFormChange("idks", e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  <option value="">-- Chọn khách sạn --</option>
                  {hotels.map((ks) => (
                    <option key={ks._id} value={ks._id}>
                      {ks.tenKS}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center">
                <Checkbox
                  checked={newRoom.mayLanh}
                  onChange={(e) =>
                    handleFormChange("mayLanh", e.target.checked)
                  }
                />
                Máy lạnh
              </div>
              <div className="flex items-center">
                <Checkbox
                  checked={newRoom.wifi}
                  onChange={(e) => handleFormChange("wifi", e.target.checked)}
                />
                Wifi
              </div>
              <div className="col-span-2">
                <label className="block mb-1 font-medium">Ảnh phòng</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
                {previewImage && (
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="mt-3 h-40 object-cover rounded"
                  />
                )}
              </div>
              <div className="col-span-2 flex justify-center gap-4 mt-4">
                <Button type="submit" variant="contained" color="primary">
                  {editingRoom ? "Cập nhật" : "Thêm mới"}
                </Button>
                <Button variant="outlined" onClick={resetForm}>
                  Huỷ
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomTypeManagement;