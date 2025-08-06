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
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from "@mui/material";
import { Pencil, Plus, Trash2 } from "lucide-react";

const CabinManagement = () => {
  const [cabins, setCabins] = useState([]);
  const [newCabin, setNewCabin] = useState({
    _id: "",
    name: "",
    description: "",
    price: 0,
    capacity: 1,
    status: "Active",
    yachtId: "",
    amenities: [],
    images: [],
    area: 0,
    floor: 0,
    isSmokingAllowed: false,
    isPetFriendly: false,
    rating: 0,
    numReviews: 0,
  });
  const [editingCabin, setEditingCabin] = useState(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [yachts, setYachts] = useState([]);

  const amenitiesOptions = [
    "TV",
    "AirConditioner",
    "Wifi",
    "MiniBar",
    "Balcony",
    "SafeBox",
    "HotTub",
  ];

  useEffect(() => {
    fetchCabins();
    fetchYachts();
  }, []);

  const fetchYachts = async () => {
  try {
    console.log("Đang gọi API để lấy danh sách du thuyền...");

    const token = localStorage.getItem("token"); // hoặc từ AsyncStorage / Context

    const response = await fetch(Config.apiYachts, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    console.log("Phản hồi từ API:", response);

    if (response.status === 401) {
      console.warn("Không có quyền truy cập. Token có thể bị thiếu hoặc hết hạn.");
      return;
    }

    const data = await response.json();

    if (Array.isArray(data)) {
      setYachts(data);
      console.log("Đã cập nhật danh sách du thuyền.");
    } else {
      console.warn("Dữ liệu không phải dạng mảng:", data);
      setYachts([]);
    }
  } catch (err) {
    console.error("Lỗi khi lấy du thuyền:", err);
  }
};

  const fetchCabins = async () => {
    try {
      const res = await fetch(Config.apiCabins, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`, // 👈 nếu API yêu cầu token
        },
      });

      const data = await res.json();

      const normalizedCabins = Array.isArray(data)
        ? data.map((cabin) => ({
            ...cabin,
            yachtId:
              typeof cabin.yachtId === "object" && cabin.yachtId !== null
                ? cabin.yachtId._id
                : cabin.yachtId,
          }))
        : [];

      setCabins(normalizedCabins);
    } catch (err) {
      console.error("Error fetching cabins:", err);
    }
  };

  const resetForm = () => {
    setNewCabin({
      _id: "",
      name: "",
      description: "",
      price: 0,
      capacity: 1,
      status: "Active",
      yachtId: "",
      amenities: [],
      images: [],
      area: 0,
      floor: 0,
      isSmokingAllowed: false,
      isPetFriendly: false,
      rating: 0,
      numReviews: 0,
    });
    setSelectedImage(null);
    setPreviewImage(null);
    setEditingCabin(null);
    setIsFormVisible(false);
  };
  const toggleCabinStatus = async (cabin) => {
    try {
      const updatedStatus = cabin.status === "Locked" ? "Active" : "Locked";

      const res = await fetch(`${Config.apiCabins}/${cabin._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: updatedStatus }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        fetchCabins();
        alert(
          `Cabin đã được ${updatedStatus === "Locked" ? "khóa" : "mở khóa"}`
        );
      } else {
        alert("Lỗi khi cập nhật trạng thái cabin.");
      }
    } catch (error) {
      console.error("Lỗi khi đổi trạng thái cabin:", error);
      alert("Đã xảy ra lỗi.");
    }
  };

  const handleImageChange = (e) => {
  const files = Array.from(e.target.files);
  setSelectedImage(files);
  if (files.length > 0) {
    setPreviewImage(URL.createObjectURL(files[0]));
  }
};


  const handleFormChange = (field, value) => {
    setNewCabin({ ...newCabin, [field]: value });
  };

  const handleAmenitiesChange = (amenity) => {
    setNewCabin((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const addCabin = async () => {
    try {
      const formData = new FormData();
      formData.append("name", newCabin.name);
      formData.append("description", newCabin.description);
      formData.append("price", newCabin.price.toString());
      formData.append("capacity", newCabin.capacity.toString());
      formData.append("status", newCabin.status);
      formData.append(
        "yachtId",
        typeof newCabin.yachtId === "string"
          ? newCabin.yachtId
          : newCabin.yachtId._id
      );
      formData.append("amenities", JSON.stringify(newCabin.amenities));
      formData.append("area", newCabin.area.toString());
      formData.append("floor", newCabin.floor.toString());
      formData.append(
        "isSmokingAllowed",
        newCabin.isSmokingAllowed ? "true" : "false"
      );
      formData.append(
        "isPetFriendly",
        newCabin.isPetFriendly ? "true" : "false"
      );
     if (selectedImage && selectedImage.length > 0) {
  selectedImage.forEach((img) => {
    formData.append("images", img); // 👈 multiple files
  });
}


      const res = await fetch(Config.apiCabins, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        fetchCabins();
        resetForm();
        alert("Cabin added successfully!");
      } else {
        alert("Error adding cabin.");
      }
    } catch (err) {
      console.error("Error adding cabin:", err);
      alert("An error occurred while adding the cabin.");
    }
  };

 const updateCabin = async () => {
  try {
    const formData = new FormData();

    formData.append("name", newCabin.name);
    formData.append("description", newCabin.description);
    formData.append("price", String(newCabin.price));
    formData.append("capacity", String(newCabin.capacity));
    formData.append("status", newCabin.status);
    formData.append("yachtId", newCabin.yachtId);
    formData.append("amenities", JSON.stringify(newCabin.amenities || []));
    formData.append("area", String(newCabin.area));
    formData.append("floor", String(newCabin.floor));
    formData.append("isSmokingAllowed", String(newCabin.isSmokingAllowed));
    formData.append("isPetFriendly", String(newCabin.isPetFriendly));

    // ✅ Nếu người dùng chọn ảnh mới → gửi ảnh mới
    if (selectedImage && selectedImage.length > 0) {
      selectedImage.forEach((file) => {
        formData.append("images", file);
      });
    }

    const response = await fetch(`${Config.apiCabins}/${newCabin._id}`, {
      method: "PUT",
      body: formData, // KHÔNG set Content-Type
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Update failed");
    }

    const result = await response.json();
    console.log("Update success:", result);
    fetchCabins();
    resetForm();
    alert("Cập nhật cabin thành công!");
  } catch (error) {
    console.error("Update error:", error);
    alert(`Lỗi: ${error.message}`);
  }
};

  return (
    <div className="min-h-screen bg-blue-50 p-6">
      <div className="max-w-6xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            🛏️ Cabin Management
          </h1>
          <button
            onClick={() => {
              resetForm();
              setIsFormVisible(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add New Cabin
          </button>
        </div>

        <TableContainer component={Paper} className="rounded-lg shadow">
          <Table>
            <TableHead className="bg-blue-600">
              <TableRow>
                <TableCell className="text-white">Name</TableCell>
                <TableCell className="text-white">Price</TableCell>
                <TableCell className="text-white">Capacity</TableCell>
                <TableCell className="text-white">Status</TableCell>
                <TableCell className="text-white">Yacht</TableCell>
                <TableCell className="text-white">Amenities</TableCell>
                <TableCell className="text-white">Area (m²)</TableCell>
                <TableCell className="text-white">Floor</TableCell>
                <TableCell className="text-white text-center">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
  {cabins.map((cabin) => (
    <React.Fragment key={cabin._id}>
      <TableRow hover sx={{ opacity: cabin.status === "Locked" ? 0.5 : 1 }}>
        <TableCell>{cabin.name}</TableCell>
        <TableCell>{cabin.price.toLocaleString("vi-VN")} đ</TableCell>
        <TableCell>{cabin.capacity}</TableCell>
        <TableCell>
          {cabin.status === "Locked" ? "Locked 🔒" : cabin.status}
        </TableCell>
        <TableCell>
          {yachts.find((y) => y._id === cabin.yachtId)?.tenDuThuyen ||
            (typeof cabin.yachtId === "object"
              ? cabin.yachtId.tenDuThuyen
              : "N/A")}
        </TableCell>
        <TableCell>{cabin.amenities.join(", ")}</TableCell>
        <TableCell>{cabin.area}</TableCell>
        <TableCell>{cabin.floor}</TableCell>
        <TableCell className="text-center flex justify-center gap-2">
          <button
           onClick={() => {
  setEditingCabin(cabin);
  setNewCabin({ ...cabin });
  setPreviewImage(
    cabin.images?.length > 0
      ? `${Config.apiURL}/${cabin.images[0]}`
      : null
  );
  setSelectedImage(null); // ✅ reset selected image
  setIsFormVisible(true);
}}

            className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
          >
            <Pencil className="w-4 h-4 inline" /> Edit
          </button>

          <button
            onClick={() => toggleCabinStatus(cabin)}
            className={`px-3 py-1 rounded ${
              cabin.status === "Locked"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-gray-600 hover:bg-gray-700"
            } text-white`}
          >
            {cabin.status === "Locked" ? "Mở khóa" : "Khóa"}
          </button>
        </TableCell>
      </TableRow>
    </React.Fragment>
  ))}
</TableBody>

          </Table>
        </TableContainer>

        {isFormVisible && (
          <div className="mt-8 bg-gray-50 p-6 rounded-xl shadow">
            <h2 className="text-xl font-bold mb-4 text-center">
              {editingCabin ? "Update Cabin" : "Add New Cabin"}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                editingCabin ? updateCabin() : addCabin();
              }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <TextField
                label="Name"
                value={newCabin.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
                fullWidth
                required
              />
              <TextField
                label="Price"
                type="number"
                value={newCabin.price}
                onChange={(e) =>
                  handleFormChange("price", Number(e.target.value))
                }
                fullWidth
                required
                inputProps={{ min: 0 }}
              />
              <TextField
                label="Capacity"
                type="number"
                value={newCabin.capacity}
                onChange={(e) =>
                  handleFormChange("capacity", Number(e.target.value))
                }
                fullWidth
                required
                inputProps={{ min: 1 }}
              />
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={newCabin.status}
                  onChange={(e) => handleFormChange("status", e.target.value)}
                  label="Status"
                >
                  <MenuItem value="Active">Active</MenuItem>
                  <MenuItem value="Locked">Locked</MenuItem>
                  <MenuItem value="Under Maintenance">
                    Under Maintenance
                  </MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth>
                <InputLabel>Yacht</InputLabel>
                <Select
                  value={
                    typeof newCabin.yachtId === "object"
                      ? newCabin.yachtId._id
                      : newCabin.yachtId
                  }
                  onChange={(e) => handleFormChange("yachtId", e.target.value)}
                  label="Yacht"
                  required
                >
                  <MenuItem value="">-- Select Yacht --</MenuItem>
                  {yachts.map((yacht) => (
                    <MenuItem key={yacht._id} value={yacht._id}>
                      {yacht.tenDuThuyen}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Area (m²)"
                type="number"
                value={newCabin.area}
                onChange={(e) =>
                  handleFormChange("area", Number(e.target.value))
                }
                fullWidth
                inputProps={{ min: 0 }}
              />
              <TextField
                label="Floor"
                type="number"
                value={newCabin.floor}
                onChange={(e) =>
                  handleFormChange("floor", Number(e.target.value))
                }
                fullWidth
              />
              <TextField
                label="Description"
                value={newCabin.description}
                onChange={(e) =>
                  handleFormChange("description", e.target.value)
                }
                fullWidth
                multiline
                rows={4}
              />
              <div className="col-span-2">
                <label className="block mb-1 font-medium">Amenities</label>
                <div className="grid grid-cols-2 gap-2">
                  {amenitiesOptions.map((amenity) => (
                    <div key={amenity} className="flex items-center">
                      <Checkbox
                        checked={newCabin.amenities.includes(amenity)}
                        onChange={() => handleAmenitiesChange(amenity)}
                      />
                      {amenity}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center">
                <Checkbox
                  checked={newCabin.isSmokingAllowed}
                  onChange={(e) =>
                    handleFormChange("isSmokingAllowed", e.target.checked)
                  }
                />
                Smoking Allowed
              </div>
              <div className="flex items-center">
                <Checkbox
                  checked={newCabin.isPetFriendly}
                  onChange={(e) =>
                    handleFormChange("isPetFriendly", e.target.checked)
                  }
                />
                Pet Friendly
              </div>
              <div className="col-span-2">
                <label className="block mb-1 font-medium">Image</label>
                <input
  type="file"
  accept="image/*"
  multiple // 👈 Cho phép chọn nhiều ảnh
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
                  {editingCabin ? "Update" : "Add"}
                </Button>
                <Button variant="outlined" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default CabinManagement;
