export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem("token");

  if (!token) {
    console.error("❌ No token found in localStorage");
    throw new Error("Authentication token is missing.");
  }

  // Chuẩn hóa headers
  const defaultHeaders: HeadersInit = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const mergedHeaders: HeadersInit = {
    ...defaultHeaders,
    ...(options.headers || {}),
  };

  console.log("📨 Headers gửi:", mergedHeaders);

  const response = await fetch(url, {
    ...options,
    headers: mergedHeaders,
    credentials: "include", // ✅ Quan trọng nếu bạn dùng CORS và token/cookie
  });

  if (!response.ok) {
    let errorMessage = "Request failed";
    try {
      const errorData = await response.json();
      errorMessage = errorData?.message || errorMessage;
    } catch (e) {
      console.error("❌ Error parsing error response:", e);
    }

    console.error("❌ API error:", errorMessage);
    throw new Error(errorMessage);
  }

  // Trả dữ liệu JSON
  return response.json();
};
