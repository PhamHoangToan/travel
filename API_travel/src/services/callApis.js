  // services/callApis.js
  import axios from 'axios';

  export const callTwoAPIsSequentially = async (userInputText, mockData) => {
    try {
      console.log('Gửi tới /parse-trip:', userInputText);

      const parseRes = await axios.post('http://localhost:5000/api/ai/parse-trip', {
        text: userInputText
      });

      const parsedData = parseRes.data;

      console.log('Phân tích thành công:', parsedData);

      if (
        !parsedData ||
        typeof parsedData !== 'object' ||
        !parsedData.destination ||
        !parsedData.startDate ||
        !parsedData.endDate
      ) {
        throw new Error('Phân tích yêu cầu thất bại: Thiếu thông tin cần thiết (đích đến, ngày bắt đầu/kết thúc)');
      }

      const planPayload = {
        destination: parsedData.destination,
        startDate: parsedData.startDate,
        endDate: parsedData.endDate,
        preferences: parsedData.preferences || '',
        data: mockData
      };

      console.log('Gửi tới /plan với:', planPayload);

      const planRes = await axios.post('http://localhost:5000/api/ai/plan', planPayload);

      if (!planRes.data || planRes.data.success !== true) {
        throw new Error('Tạo lịch trình thất bại: ' + (planRes.data?.message || 'Lỗi không xác định'));
      }

      return {
        parsed: parsedData,
        planned: planRes.data
      };
    } catch (error) {
      const msg = error.response?.data?.message || error.message || 'Lỗi không xác định';
      console.error(' Lỗi khi gọi AI APIs:', msg);
      throw new Error('Lỗi khi gọi API: ' + msg);
    }
  };