import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import React from "react";
import { Config } from "../config";
import { jwtDecode } from "jwt-decode";

export default function Timeline() {
  const [role, setRole] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      const decoded: any = jwtDecode(token);
      const currentRole = decoded.role;
      setRole(currentRole);

      let endpoint = "";
      if (currentRole === "transportAgency") {
        endpoint = "carBooking";
      } else if (currentRole === "yachtOwner") {
        endpoint = "duthuyen";
      } else if (currentRole === "admin") {
        endpoint = "";
      } else {
        endpoint = "khachsan";
      }

      try {
        if (endpoint) {
          const res = await fetch(`${Config.apiURL}/${endpoint}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const result = await res.json();
          const data = Array.isArray(result) ? result : result.data;
          setTimeline(data);
        }

        if (currentRole === "admin") {
          const postRes = await fetch(`${Config.apiURL}/tintuc`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const postData = await postRes.json();
          const postList = Array.isArray(postData.tinTucs) ? postData.tinTucs : [];

          setPosts(postList);
        }
      } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
      }
    };

    fetchData();
  }, []);

  const title = () => {
    switch (role) {
      case "transportAgency":
        return "Lịch trình xe";
      case "yachtOwner":
        return "Danh sách du thuyền";
      case "admin":
        return "Danh sách bài viết";
      default:
        return "Danh sách khách sạn";
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow">
      <h2 className="text-lg font-semibold mb-4 text-gray-800">{title()}</h2>

      {role === "admin" && Array.isArray(posts) && posts.length > 0 && (

        <div className="flex flex-col space-y-4">
  {posts.map((post, idx) => (
    <motion.div
      key={idx}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.1 }}
      whileHover={{ scale: 1.02 }}
      className="p-4 bg-gray-100 rounded-xl shadow-sm border border-gray-200"
    >
      <h3 className="text-sm font-bold text-blue-700">{post.tieuDe}</h3>
      <p className="text-xs text-gray-600 mt-1">{post.noiDung}</p>
    </motion.div>
  ))}
</div>
  
      )}

      {role === "transportAgency" &&
        timeline.map((t, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ scale: 1.03 }}
            className="p-4 mb-3 rounded-xl bg-green-100 text-green-800"
          >
            <div className="text-sm font-medium">
              {t.pickupLocation} ➔ {t.dropoffLocation}
            </div>
            <div className="text-xs">
              {new Date(t.pickupDate).toLocaleString()} -{" "}
              {new Date(t.dropoffDate).toLocaleString()}
            </div>
          </motion.div>
        ))}

      {role === "yachtOwner" &&
        timeline.map((t, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ scale: 1.03 }}
            className="p-4 mb-3 rounded-xl bg-purple-100 text-purple-800"
          >
            <div className="text-sm font-medium">{t.tenDuThuyen}</div>
            <div className="text-xs">{t.diemDi} ➔ {t.diemDen}</div>
            <div className="text-xs">
              Khởi hành:{" "}
              {t.thoiGianKhoiHanh
                ? new Date(t.thoiGianKhoiHanh).toLocaleString()
                : "Chưa có thời gian"}
            </div>
          </motion.div>
        ))}

      {role !== "admin" && role !== "transportAgency" && role !== "yachtOwner" &&
        timeline.map((ks, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ scale: 1.03 }}
            className="p-4 mb-3 rounded-xl bg-blue-100 text-blue-800"
          >
            <div className="text-sm font-medium">{ks.tenKS}</div>
            <div className="text-xs">{ks.diaChi || "Chưa cập nhật địa chỉ"}</div>
          </motion.div>
        ))}
    </div>
  );
}
