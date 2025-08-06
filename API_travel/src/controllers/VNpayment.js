import crypto from 'crypto';
import qs from 'qs';
import DatVeCabin from '../model/DatVeCabin'; // Đảm bảo import đúng
import TourBooking from '../model/TourBooking'; // đảm bảo đường dẫn đúng

const vnp_TmnCode = 'KA4SYIU8';
const vnp_HashSecret = '1KHITQ9K5JX2FCRGP48D6FVYOJLTLFWD';
const vnp_Url = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const vnp_ReturnUrl = 'https://yourdomain.com/payment-return';

export const createPayment = (req, res) => {
  try {
    const ipAddr = req.headers['x-forwarded-for']?.split(',')[0]
      || req.connection?.remoteAddress
      || req.socket?.remoteAddress;

    const { orderId, totalPrice, userEmail } = req.body;

    if (!orderId || !totalPrice || isNaN(totalPrice) || !userEmail) {
      return res.status(400).json({ message: 'Invalid data' });
    }

    const date = new Date();
    const createDate = formatDate(date);
    const expireDate = formatDate(new Date(date.getTime() + 15 * 60 * 1000));
    const amount = Math.round(Number(totalPrice) * 100); // nhân 100

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: orderId.toString(),
      vnp_OrderInfo: `Thanhtoandonhang${orderId}`,
      vnp_OrderType: 'other',
      vnp_Amount: amount,
      vnp_ReturnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate
    };

    const sortedParams = sortObject(vnp_Params);

    // Tạo chuỗi dữ liệu để ký (không bao gồm vnp_SecureHash, và encode từng value)
    const rawDataToSign = Object.entries(sortedParams)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
    
    // Tạo chữ ký SHA512
    const hmac = crypto.createHmac('sha512', vnp_HashSecret);
    const secureHash = hmac.update(rawDataToSign).digest('hex').toUpperCase();
    
    // Gắn chữ ký vào params
    sortedParams.vnp_SecureHash = secureHash;
    sortedParams.vnp_SecureHashType = 'SHA512';
    
    // Tạo URL thanh toán (với encode full)
    const paymentUrl = vnp_Url + '?' + qs.stringify(sortedParams, { encode: true });
    
    console.log('Final params:', sortedParams);
    console.log('Payment URL:', paymentUrl);
    

    return res.json({
      code: '00',
      message: 'Success',
      paymentUrl
    });

  } catch (error) {
    console.error(' Error creating payment:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};


function formatDate(date) {
  const pad = n => (n < 10 ? '0' + n : n);
  return (
    date.getFullYear().toString() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

function sortObject(obj) {
  return Object.keys(obj).sort().reduce((acc, key) => {
    acc[key] = obj[key];
    return acc;
  }, {});
}


export const createCabinVNPayPayment = async (req, res) => {
  console.log('Starting VNPay payment creation', { body: req.body });
  try {
    const ipAddr =
      req.headers['x-forwarded-for']?.split(',')[0] ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      '127.0.0.1';
    console.log('Client IP address:', ipAddr);

    const { bookingId } = req.body;
    console.log('Received bookingId:', bookingId);

    if (!bookingId) {
      console.error('Missing bookingId');
      return res.status(400).json({ message: 'Missing bookingId' });
    }

    if (!vnp_TmnCode || !vnp_HashSecret || !vnp_Url ) {
      console.error('VNPay configuration missing', {
        vnp_TmnCode: !!vnp_TmnCode,
        vnp_HashSecret: !!vnp_HashSecret,
        vnp_Url: !!vnp_Url,
      
      });
      return res.status(500).json({ message: 'VNPay configuration error' });
    }

    const booking = await DatVeCabin.findById(bookingId);
    if (!booking) {
      console.error('Booking not found', { bookingId });
      return res.status(404).json({ message: 'Booking not found' });
    }
    console.log('Booking found', { bookingId, totalPrice: booking.totalPrice });

    const orderId = booking._id.toString();
    const totalPrice = booking.totalPrice;
    const userEmail = booking.contactInfo.email;
    console.log('Booking details', { orderId, totalPrice, userEmail });

    const date = new Date();
    const createDate = formatDate(date);
    const expireDate = formatDate(new Date(date.getTime() + 15 * 60 * 1000));
    const amount = Math.round(Number(totalPrice) * 100); // VNPay requires amount in VND * 100
    console.log('VNPay parameters', { createDate, expireDate, amount });

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: orderId,
      vnp_OrderInfo: `thanhtoancabin${orderId}`,
      vnp_OrderType: 'other',
      vnp_Amount: amount,
      vnp_ReturnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const sortedParams = sortObject(vnp_Params);
    console.log('Sorted VNPay parameters', sortedParams);

    const rawDataToSign = Object.entries(sortedParams)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
    console.log('Raw data to sign', rawDataToSign);

    const hmac = crypto.createHmac('sha512', vnp_HashSecret);
    const secureHash = hmac.update(rawDataToSign).digest('hex').toUpperCase();
    console.log('Generated secure hash', secureHash);

    sortedParams.vnp_SecureHash = secureHash;
    sortedParams.vnp_SecureHashType = 'SHA512';

    const paymentUrl = `${vnp_Url}?${qs.stringify(sortedParams, { encode: true })}`;
    console.log('Generated payment URL', paymentUrl);

    return res.json({
      code: '00',
      message: 'Success',
      paymentUrl,
    });
  } catch (error) {
    console.error('Error creating VNPay payment for cabin:', {
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};






function formatDate(date) {
  const yyyy = date.getFullYear();
  const MM = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${yyyy}${MM}${dd}${hh}${mm}${ss}`;
}

function sortObject(obj) {
  const sorted = {};
  Object.keys(obj)
    .sort()
    .forEach((key) => {
      sorted[key] = obj[key];
    });
  return sorted;
}

export const createTourVNPayPayment = async (req, res) => {
  console.log('Starting VNPay payment creation for tour', { body: req.body });

  try {
    const ipAddr =
      req.headers['x-forwarded-for']?.split(',')[0] ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      '127.0.0.1';

    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ message: 'Missing bookingId' });

    if (!vnp_TmnCode || !vnp_HashSecret || !vnp_Url) {
      return res.status(500).json({ message: 'VNPay configuration error' });
    }

    const booking = await TourBooking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const orderId = booking._id.toString();
    const totalAmount = booking.totalAmount;
    const amount = Math.round(Number(totalAmount) * 100);

    const date = new Date();
    const createDate = formatDate(date);
    const expireDate = formatDate(new Date(date.getTime() + 15 * 60 * 1000));

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: orderId,
      vnp_OrderInfo: `thanhtoantour_${orderId}`,
      vnp_OrderType: 'other',
      vnp_Amount: amount,
      vnp_ReturnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const sortedParams = sortObject(vnp_Params);
    const rawDataToSign = Object.entries(sortedParams)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');

    const hmac = crypto.createHmac('sha512', vnp_HashSecret);
    const secureHash = hmac.update(rawDataToSign).digest('hex').toUpperCase();

    sortedParams.vnp_SecureHash = secureHash;
    sortedParams.vnp_SecureHashType = 'SHA512';

    const paymentUrl = `${vnp_Url}?${qs.stringify(sortedParams, { encode: true })}`;

    return res.json({
      code: '00',
      message: 'Success',
      paymentUrl,
    });
  } catch (error) {
    console.error('Error creating VNPay payment for tour:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};


export const createVNPayCheckout = async (req, res) => {
  try {
    const ipAddr =
      req.headers['x-forwarded-for']?.split(',')[0] ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      '127.0.0.1';

    const { orderId, totalPrice, userEmail } = req.body;
    if (!orderId || !totalPrice || !userEmail) {
      return res.status(400).json({ message: 'Thiếu dữ liệu orderId, totalPrice hoặc userEmail' });
    }

    // Tính số tiền cần thanh toán (đơn vị VNĐ x 100)
    const amount = Math.round(Number(totalPrice) * 100);

    const date = new Date();
    const createDate = formatDate(date); // YYYYMMDDHHmmss
    const expireDate = formatDate(new Date(date.getTime() + 15 * 60 * 1000)); // +15 phút

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: orderId,
      vnp_OrderInfo: `thanhtoantour_${orderId}`,
      vnp_OrderType: 'other',
      vnp_Amount: amount,
      vnp_ReturnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    // Sắp xếp params
    const sortedParams = Object.fromEntries(
      Object.entries(vnp_Params).sort(([a], [b]) => a.localeCompare(b))
    );

    
const signData = Object.entries(sortedParams)
  .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
  .join('&');

const hmac = crypto.createHmac('sha512', vnp_HashSecret);
const secureHash = hmac.update(signData).digest('hex').toUpperCase();

    sortedParams.vnp_SecureHash = secureHash;

    const paymentUrl = `${vnp_Url}?${qs.stringify(sortedParams, { encode: true })}`;

    return res.json({
      code: '00',
      message: 'Tạo URL thành công',
      paymentUrl,
    });
  } catch (error) {
    console.error('Lỗi tạo thanh toán VNPay:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: error.message });
  }
};


export const handleVNPayCallback = async (req, res) => {
  console.log('Received VNPay callback', { query: req.query });
  try {
    const vnp_ResponseCode = req.query.vnp_ResponseCode;
    const vnp_TxnRef = req.query.vnp_TxnRef;
    console.log('Callback details', { vnp_ResponseCode, vnp_TxnRef });

    if (vnp_ResponseCode === '00') {
      console.log('Payment successful, updating booking', { vnp_TxnRef });
      const updatedBooking = await DatVeCabin.findByIdAndUpdate(
        vnp_TxnRef,
        {
          paymentStatus: 'Paid',
          status: 'Confirmed',
          paymentMethod: 'VNPay',
        },
        { new: true }
      );
      console.log('Booking updated', updatedBooking);
      return res.redirect('/payment-success'); // Adjust URL as needed
    } else {
      console.warn('Payment failed', { vnp_ResponseCode, vnp_TxnRef });
      return res.redirect('/payment-failed');
    }
  } catch (error) {
    console.error('Error handling VNPay callback:', {
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).send('Error');
  }
};