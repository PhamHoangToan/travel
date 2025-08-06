import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Config } from "../config";
import { fetchWithAuth } from "../utils/fetchWithAuth";

const API_BASE_URL = Config.apilogin;

const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loginRole, setLoginRole] = useState<"admin" | "hotelOwner" | "yachtOwner" | "transportAgency">("admin");

 const fetchUserData = async () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.log("Không tìm thấy token trong localStorage, bỏ qua fetchUserData");
      return;
    }

    // Gọi song song 2 API
    const [carData, bookingData,CabinData,RoomData,YachtData,khachsanData,bookingRoom] = await Promise.all([
      fetchWithAuth("http://192.168.1.9:3001/api/car"),
      fetchWithAuth("http://192.168.1.44:3001/api/carBooking"),
      fetchWithAuth("http://192.168.1.44:3001/api/cabin"),
       fetchWithAuth("http://192.168.1.44:3001/api/Phong"),
       fetchWithAuth("http://192.168.1.44:3001/api/duthuyen"),
       fetchWithAuth("http://192.168.1.44:3001/api/khachsan"),
       fetchWithAuth("http://192.168.1.44:3001/api/don-dat-phong"),
    ]);

    console.log(" Dữ liệu xe:", carData);
    console.log(" Dữ liệu đặt xe:", bookingData);
console.log("Dữ liệu cabin:", CabinData);
console.log("Dữ liệu Room:", RoomData);
console.log("Dữ liệu Yacht:", YachtData);
console.log("Dữ liệu khach san:", khachsanData);
console.log("Dữ liệu don dat phong:", bookingRoom);
  } catch (error) {
    console.error("❌ Lỗi xác thực hoặc token:", error);
  }
};

  const handleLogin = async (email: string, password: string) => {

    try {
         localStorage.removeItem("token");
    localStorage.removeItem("role");
      const url =
        loginRole === "admin"
          ? `${API_BASE_URL}/login`
          : loginRole === "hotelOwner"
          ? `${Config.apichukhachsan}/login`
          : loginRole === "yachtOwner"
          ? `${Config.apiChuDuThuyen}/login`
          : `${Config.apiDonViVanChuyen}/login`;
      console.log("Config.apiDonViVanChuyen:", Config.apiDonViVanChuyen);
      console.log("Login URL:", url);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, matKhau: password }),
      });

      const data = await response.json();
      console.log("Login response data:", data);

      if (!response.ok || !data.token) {
        alert(data.message || "Đăng nhập thất bại!");
        return;
      }

      const userData =
        loginRole === "admin"
          ? data.Admin
          : loginRole === "hotelOwner"
          ? data.chuKhachSan
          : loginRole === "yachtOwner"
          ? data.chuDuThuyen
          : data.agency;;

      console.log("Token to save:", data.token);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("role", loginRole);

      alert("Đăng nhập thành công!");

      // Gọi fetchUserData sau khi lưu token
      await fetchUserData();

      if (
        (loginRole === "hotelOwner" || loginRole === "yachtOwner" || loginRole === "transportAgency") &&
        data.firstLogin === true
      ) {
        navigate("/change-password", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
      alert("Đã xảy ra lỗi trong quá trình đăng nhập.");
    }
  };

  const handleRegister = async (username: string, email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hoten: username, email, matKhau: password }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Đăng ký thất bại!");
        return;
      }

      alert("Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.");
      setIsLogin(true);
    } catch (error) {
      console.error("Lỗi đăng ký:", error);
      alert("Đã xảy ra lỗi trong quá trình đăng ký.");
    }
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center bg-cover bg-center"
      style={{
        backgroundImage:
          "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1470&q=80')",
      }}
    >
      <div className="absolute inset-0 bg-black bg-opacity-40"></div>

      <div className="relative backdrop-blur-lg bg-white/10 border border-white/30 rounded-3xl p-10 w-[400px] max-w-sm z-10">
        <div className="flex justify-between mb-6">
          <button
            className={`text-xl font-semibold ${isLogin ? "text-white border-b-2 border-green-400" : "text-gray-300"}`}
            onClick={() => setIsLogin(true)}
          >
            Đăng nhập
          </button>
          <button
            className={`text-xl font-semibold ${!isLogin ? "text-white border-b-2 border-green-400" : "text-gray-300"}`}
            onClick={() => setIsLogin(false)}
          >
            Đăng ký
          </button>
        </div>

        {isLogin && (
          <div className="flex justify-center gap-2 mb-4 flex-wrap">
            <button
              onClick={() => setLoginRole("admin")}
              className={`px-3 py-1 rounded-full ${
                loginRole === "admin" ? "bg-green-500 text-white" : "bg-white/20 text-white"
              }`}
            >
              Admin
            </button>
            <button
              onClick={() => setLoginRole("hotelOwner")}
              className={`px-3 py-1 rounded-full ${
                loginRole === "hotelOwner" ? "bg-green-500 text-white" : "bg-white/20 text-white"
              }`}
            >
              Chủ khách sạn
            </button>
            <button
              onClick={() => setLoginRole("yachtOwner")}
              className={`px-3 py-1 rounded-full ${
                loginRole === "yachtOwner" ? "bg-green-500 text-white" : "bg-white/20 text-white"
              }`}
            >
              Chủ du thuyền
            </button>
            <button
              onClick={() => setLoginRole("transportAgency")}
              className={`px-3 py-1 rounded-full ${
                loginRole === "transportAgency" ? "bg-green-500 text-white" : "bg-white/20 text-white"
              }`}
            >
              Đơn vị vận chuyển
            </button>
          </div>
        )}

        {isLogin ? (
          <LoginForm onLogin={handleLogin} />
        ) : (
          <SignupForm onRegister={handleRegister} />
        )}
      </div>

      <div className="absolute top-10 left-10 text-white z-10">
        <h1 className="text-5xl font-bold">
          Dream
          <br />
          Destination
        </h1>
        <p className="italic mt-2">Du lịch với những điều tốt nhất</p>
      </div>
    </div>
  );
};

// --------------------- LoginForm -----------------------
interface LoginFormProps {
  onLogin: (email: string, password: string) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(email, password);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center bg-white/20 rounded-full px-4 py-2">
        <input
          type="email"
          placeholder="Nhập email"
          className="bg-transparent outline-none text-white flex-1 placeholder-gray-300"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <span className="text-white text-xl">📧</span>
      </div>

      <div className="flex items-center bg-white/20 rounded-full px-4 py-2">
        <input
          type="password"
          placeholder="Nhập mật khẩu"
          className="bg-transparent outline-none text-white flex-1 placeholder-gray-300"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <span className="text-white text-xl">🔒</span>
      </div>

      <button
        type="submit"
        className="bg-green-400 text-black font-semibold py-2 rounded-full hover:bg-green-500 transition"
      >
        Đăng nhập
      </button>
    </form>
  );
};

// --------------------- SignupForm -----------------------
interface SignupFormProps {
  onRegister: (username: string, email: string, password: string) => void;
}

const SignupForm: React.FC<SignupFormProps> = ({ onRegister }) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRegister(username, email, password);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center bg-white/20 rounded-full px-4 py-2">
        <input
          type="text"
          placeholder="Nhập họ tên"
          className="bg-transparent outline-none text-white flex-1 placeholder-gray-300"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <span className="text-white text-xl">👤</span>
      </div>

      <div className="flex items-center bg-white/20 rounded-full px-4 py-2">
        <input
          type="email"
          placeholder="Nhập email"
          className="bg-transparent outline-none text-white flex-1 placeholder-gray-300"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <span className="text-white text-xl">📧</span>
      </div>

      <div className="flex items-center bg-white/20 rounded-full px-4 py-2">
        <input
          type="password"
          placeholder="Nhập mật khẩu"
          className="bg-transparent outline-none text-white flex-1 placeholder-gray-300"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <span className="text-white text-xl">🔒</span>
      </div>

      <button
        type="submit"
        className="bg-green-400 text-black font-semibold py-2 rounded-full hover:bg-green-500 transition"
      >
        Đăng ký
      </button>
    </form>
  );
};

export default AuthPage;