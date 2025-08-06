import React, { useEffect, useState } from "react";
import { axiosInstance } from "../utils/axiosInstance";
import { Config } from "../config";

interface KhuyenMai {
  _id?: string;
  tenKhuyenMai: string;
  moTa: string;
  phanTramGiam: number;
  soLuong: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  dieuKienApDung: string;
  trangThai: string;
  creatorType: "admin" | "hotelOwner" | "yachtOwner";
}

const defaultForm: KhuyenMai = {
  tenKhuyenMai: "",
  moTa: "",
  phanTramGiam: 0,
  soLuong: 0,
  ngayBatDau: "",
  ngayKetThuc: "",
  dieuKienApDung: "",
  trangThai: "hoạt động",
  creatorType: "admin",
};

const ManagePromotion: React.FC = () => {
  const [promotions, setPromotions] = useState<KhuyenMai[]>([]);
  const [form, setForm] = useState<KhuyenMai>(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<"admin" | "hotelOwner" | "yachtOwner" | null>(null);

  useEffect(() => {
    const role = localStorage.getItem("role") as "admin" | "hotelOwner" | "yachtOwner" | null;
    setUserRole(role);
  }, []);

  useEffect(() => {
    if (userRole) {
      fetchPromotions(userRole);
      setForm((prev) => ({ ...prev, creatorType: userRole }));
    }
  }, [userRole]);

  const fetchPromotions = async (role: string | null) => {
    try {
      const res = await axiosInstance.get("http://192.168.1.12:3001/api/khuyenmai");
      const filtered =
        role === "admin" ? res.data : res.data.filter((km: KhuyenMai) => km.creatorType === role);
      setPromotions(filtered);
    } catch (error) {
      console.error("Lỗi khi tải khuyến mãi:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const finalForm = {
        ...form,
        creatorType: userRole ?? "admin",
      };

      if (editingId) {
        await axiosInstance.put(`${Config.apiURL}/khuyenmai/${editingId}`, finalForm);
      } else {
        await axiosInstance.post(`${Config.apiURL }/khuyenmai`, finalForm);
      }

      resetForm();
      fetchPromotions(userRole);
    } catch (error) {
      console.error("Lỗi khi lưu khuyến mãi:", error);
    }
  };

  const handleAddNew = () => {
    setForm({ ...defaultForm, creatorType: userRole ?? "admin" });
    setEditingId(null);
    setShowForm(true);
  };

 const handleEdit = (promo: KhuyenMai) => {
  const formatDate = (dateStr: string) => dateStr.split("T")[0];

  setForm({
    ...promo,
    ngayBatDau: formatDate(promo.ngayBatDau),
    ngayKetThuc: formatDate(promo.ngayKetThuc),
  });

  setEditingId(promo._id!);
  setShowForm(true);
};


  const handleDelete = async (id: string) => {
    if (window.confirm("Bạn có chắc muốn xoá khuyến mãi này?")) {
      try {
        await axiosInstance.delete(`${Config.apiURL }/khuyenmai/${id}`);
        fetchPromotions(userRole);
      } catch (error) {
        console.error("Lỗi khi xoá:", error);
      }
    }
  };

  const resetForm = () => {
    setForm({ ...defaultForm, creatorType: userRole ?? "admin" });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-4xl font-semibold text-center text-indigo-700 mb-8">
        Quản lý khuyến mãi
      </h1>

      <div className="flex justify-end mb-6">
        <button
          onClick={handleAddNew}
          className="bg-green-500 hover:bg-green-600 text-white font-medium px-5 py-2 rounded-lg shadow"
        >
          ➕ Thêm khuyến mãi
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-md p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border border-gray-200 mb-10"
        >
          <input
            className="input-style"
            placeholder="Tên khuyến mãi"
            value={form.tenKhuyenMai}
            onChange={(e) => setForm({ ...form, tenKhuyenMai: e.target.value })}
          />
          <input
            className="input-style"
            placeholder="Mô tả"
            value={form.moTa}
            onChange={(e) => setForm({ ...form, moTa: e.target.value })}
          />
          <input
            type="number"
            className="input-style"
            placeholder="Phần trăm giảm"
            value={form.phanTramGiam}
            onChange={(e) => setForm({ ...form, phanTramGiam: Number(e.target.value) })}
          />
          <input
            type="number"
            className="input-style"
            placeholder="Số lượng"
            value={form.soLuong}
            onChange={(e) => setForm({ ...form, soLuong: Number(e.target.value) })}
          />
          <input
            type="date"
            className="input-style"
            value={form.ngayBatDau}
            onChange={(e) => setForm({ ...form, ngayBatDau: e.target.value })}
          />
          <input
            type="date"
            className="input-style"
            value={form.ngayKetThuc}
            onChange={(e) => setForm({ ...form, ngayKetThuc: e.target.value })}
          />
          <input
            className="input-style"
            placeholder="Điều kiện áp dụng"
            value={form.dieuKienApDung}
            onChange={(e) => setForm({ ...form, dieuKienApDung: e.target.value })}
          />
          <div className="input-style bg-gray-100 text-gray-700">
            {form.creatorType === "admin" && "Admin"}
            {form.creatorType === "hotelOwner" && "Hotel Owner"}
            {form.creatorType === "yachtOwner" && "Yacht Owner"}
          </div>

          <div className="md:col-span-2 flex justify-end gap-4 pt-2">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-medium"
            >
              {editingId ? "💾 Cập nhật" : "✅ Thêm"}
            </button>
            <button
              type="button"
              className="bg-gray-500 hover:bg-gray-600 text-white px-5 py-2 rounded-lg"
              onClick={resetForm}
            >
              ❌ Huỷ
            </button>
          </div>
        </form>
      )}

      <div className="overflow-auto rounded-lg border border-gray-200 shadow-md">
        <table className="min-w-full text-sm text-left bg-white">
          <thead className="bg-indigo-100 text-indigo-800">
            <tr>
              <th className="p-3 border">Tên</th>
              <th className="p-3 border">Giảm (%)</th>
              <th className="p-3 border">Số lượng</th>
              <th className="p-3 border">Từ</th>
              <th className="p-3 border">Đến</th>
              <th className="p-3 border">Điều kiện</th>
              <th className="p-3 border">Trạng thái</th>
              <th className="p-3 border">Người tạo</th>
              <th className="p-3 border text-center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {promotions.map((promo) => (
              <tr key={promo._id} className="hover:bg-gray-50">
                <td className="p-3 border">{promo.tenKhuyenMai}</td>
                <td className="p-3 border">{promo.phanTramGiam}%</td>
                <td className="p-3 border">{promo.soLuong}</td>
                <td className="p-3 border">{promo.ngayBatDau.split("T")[0]}</td>
                <td className="p-3 border">{promo.ngayKetThuc.split("T")[0]}</td>
                <td className="p-3 border">{promo.dieuKienApDung}</td>
                <td className="p-3 border">{promo.trangThai}</td>
                <td className="p-3 border">
                  {promo.creatorType === "admin" && "Admin"}
                  {promo.creatorType === "hotelOwner" && "Hotel Owner"}
                  {promo.creatorType === "yachtOwner" && "Yacht Owner"}
                </td>
                <td className="p-3 border flex justify-center gap-2">
                  <button
                    className="bg-yellow-400 hover:bg-yellow-500 text-white px-3 py-1 rounded"
                    onClick={() => handleEdit(promo)}
                  >
                    ✏️
                  </button>
                  <button
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded"
                    onClick={() => handleDelete(promo._id!)}
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
            {promotions.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center py-5 text-gray-500">
                  Không có khuyến mãi nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManagePromotion;
