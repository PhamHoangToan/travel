import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { KhachHang } from '../model/KhachHang.js';
import axios from 'axios';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleLogin = async (req, res) => {
  const { idToken } = req.body;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture } = payload;

    let user = await KhachHang.findOne({ email });
    if (!user) {
      user = await KhachHang.create({
        email,
        name,
        avatar: picture,
      });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ token, user });
  } catch (err) {
    res.status(400).json({ error: 'Xác thực Google thất bại' });
  }
};

//face

const JWT_SECRET = process.env.JWT_SECRET;

export const facebookLogin = async (req, res) => {
  const { accessToken } = req.body;

  try {
    // Lấy thông tin người dùng từ Facebook
    const fbRes = await axios.get(
      `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${accessToken}`
    );

    const { id, name, email, picture } = fbRes.data;

    let user = await KhachHang.findOne({ facebookId: id });

    if (!user) {
      user = new KhachHang({
        facebookId: id,
        name,
        email,
        avatar: picture?.data?.url,
      });
      await user.save();
    }

    // Tạo JWT token
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ token, user });
  } catch (err) {
    console.error('Facebook login error:', err.response?.data || err.message);
    res.status(400).json({ error: 'Đăng nhập Facebook thất bại.' });
  }
};
export const googleLoginKH = async (req, res) => {
  const { email, name, photoUrl } = req.body;

  try {
    if (!email || !name) {
      return res.status(400).json({ error: 'Email và tên là bắt buộc.' });
    }

    let user = await KhachHang.findOne({ email });

    if (!user) {
      user = new KhachHang({
        name,
        email,
        password: null,
        cccd: null,
        ngaySinh: null,
        idDatPhong: null,
        token: null,
        sdt: null,
        avatar: photoUrl || null,
        googleId: null,
      });

      await user.save();
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, {
      expiresIn: '7d',
    });


    user.token = token;
    await user.save();
    console.log("id kh:"+ user._id) ;
    console.log(typeof user._id);
    // Trả về user gọn gàng hơn nếu cần
    res.status(200).json({
      token,
      user: {
         id: user._id, 
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    console.error('Google login error:', err);
    res.status(500).json({ error: 'Đăng nhập Google thất bại.' });
  }
};