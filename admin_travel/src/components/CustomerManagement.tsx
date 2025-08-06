import React, { useState, useEffect } from "react";
import { Config } from "../config";

interface Customer {
  _id: string;
  name: string;
  email: string;
  password: string;
  cccd: string;
  ngaySinh: string;
  sdt: string;
  idDatPhong: string | null;
}

const CustomerManagement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(Config.apiKhachHang);
      if (!response.ok) throw new Error("Failed to fetch customers");
      const data: Customer[] = await response.json();
      setCustomers(data);
    } catch (error) {
      setError("Error fetching customers");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedCustomer) return;
    const method = isEditing ? "PUT" : "POST";
    const url = isEditing ? `${Config.apiKhachHang}/${selectedCustomer._id}` : Config.apiKhachHang;

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedCustomer),
      });

      if (!response.ok) throw new Error("Failed to save customer");
      fetchCustomers();
      setSelectedCustomer(null);
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving customer:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa khách hàng này?")) return;
    try {
      const response = await fetch(`${Config.apiKhachHang}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete customer");
      fetchCustomers();
    } catch (error) {
      console.error("Error deleting customer:", error);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-2xl shadow-md p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">Quản lý khách hàng</h2>

        {loading && <p className="text-gray-500">Đang tải dữ liệu...</p>}
        {error && <p className="text-red-500">{error}</p>}

        <div className="overflow-x-auto rounded-md shadow mt-4">
          <table className="min-w-full table-auto border border-gray-200">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Tên</th>
                <th className="px-4 py-2 text-left font-medium">Email</th>
                <th className="px-4 py-2 text-left font-medium">Số điện thoại</th>
                <th className="px-4 py-2 text-left font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white text-gray-700">
              {customers.map((customer) => (
                <tr key={customer._id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2">{customer.name}</td>
                  <td className="px-4 py-2">{customer.email}</td>
                  <td className="px-4 py-2">{customer.sdt}</td>
                  <td className="px-4 py-2 space-x-2">
                    <button
                      onClick={() => {
                        setSelectedCustomer(customer);
                        setIsEditing(true);
                      }}
                      className="bg-yellow-400 hover:bg-yellow-500 text-white px-3 py-1 rounded shadow"
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => handleDelete(customer._id)}
                      className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded shadow"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedCustomer && (
          <div className="mt-6 bg-gray-50 rounded-xl p-6 border border-gray-200 shadow-inner">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">
              {isEditing ? "Chỉnh sửa khách hàng" : "Thêm khách hàng"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Tên khách hàng"
                value={selectedCustomer.name}
                onChange={(e) => setSelectedCustomer({ ...selectedCustomer, name: e.target.value })}
                className="p-3 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="email"
                placeholder="Email"
                value={selectedCustomer.email}
                onChange={(e) => setSelectedCustomer({ ...selectedCustomer, email: e.target.value })}
                className="p-3 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Số điện thoại"
                value={selectedCustomer.sdt}
                onChange={(e) => setSelectedCustomer({ ...selectedCustomer, sdt: e.target.value })}
                className="p-3 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleSave}
                className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-lg shadow"
              >
                Lưu
              </button>
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setIsEditing(false);
                }}
                className="bg-gray-400 hover:bg-gray-500 text-white px-5 py-2 rounded-lg shadow"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerManagement;