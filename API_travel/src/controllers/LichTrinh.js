import LichTrinh from '../model/LichTrinh.js';

export const createLichTrinh = async (req, res) => {
  try {
    const newLichTrinh = new LichTrinh(req.body);
    const saved = await newLichTrinh.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getAllLichTrinh = async (req, res) => {
  try {
    const data = await LichTrinh.find().populate('cabinId yachtId');
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getLichTrinhById = async (req, res) => {
  try {
    const item = await LichTrinh.findById(req.params.id).populate('cabinId yachtId');
    if (!item) return res.status(404).json({ error: 'Lịch trình không tồn tại' });
    res.status(200).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateLichTrinh = async (req, res) => {
  try {
    const updated = await LichTrinh.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ error: 'Lịch trình không tồn tại' });
    res.status(200).json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteLichTrinh = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await LichTrinh.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Lịch trình không tồn tại' });
    }

    res.status(200).json({ message: 'Đã khóa lịch trình thành công' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const searchLichTrinh = async (req, res) => {
  try {
    const { startDate, endDate, departurePort, destinationPort, status, yachtId } = req.query;
    const filter = {};

    if (startDate) filter.startDate = { $gte: new Date(startDate) };
    if (endDate) filter.endDate = { ...(filter.endDate || {}), $lte: new Date(endDate) };
    if (departurePort) filter.departurePort = { $regex: departurePort, $options: 'i' };
    if (destinationPort) filter.destinationPort = { $regex: destinationPort, $options: 'i' };
    if (status) filter.status = status;
    if (yachtId) filter.yachtId = yachtId;

    const lichtrinhs = await LichTrinh.find(filter)
      .populate('cabinId')
      .populate('yachtId');

    res.status(200).json(lichtrinhs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const updateLichTrinhStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Scheduled', 'Ongoing', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const lichTrinh = await LichTrinh.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!lichTrinh) return res.status(404).json({ error: 'Lịch trình không tồn tại' });

    res.status(200).json({ message: 'Cập nhật trạng thái thành công', lichTrinh });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const getLichTrinhByYachtId = async (req, res) => {
  try {
    const { yachtId } = req.params;
    const lichtrinhs = await LichTrinh.find({ yachtId }).populate('cabinId');
    res.status(200).json(lichtrinhs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const getUpcomingLichTrinh = async (req, res) => {
  try {
    const today = new Date();
    const lichtrinhs = await LichTrinh.find({ startDate: { $gte: today }, status: 'Scheduled' });
    res.status(200).json(lichtrinhs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const getLichTrinh = async (req, res) => {
  try {
    const { yachtId, date } = req.query;

    if (!yachtId || !date) {
      return res.status(400).json({ message: 'Thiếu yachtId hoặc date' });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const lichTrinh = await LichTrinh.findOne({
      yachtId,
      startDate: { $gte: startOfDay, $lte: endOfDay },
    });

    if (!lichTrinh) {
      return res.status(404).json({ message: 'Không tìm thấy lịch trình' });
    }

    res.json(lichTrinh);
  } catch (error) {
    console.error('Lỗi lấy lịch trình:', error);
    res.status(500).json({ message: 'Lỗi máy chủ' });
  }
};

export const updateLockStatus = async (req, res) => {
  const { id } = req.params;
  const { isLocked } = req.body;

  try {
    const itinerary = await LichTrinh.findById(id);

    if (!itinerary) {
      return res.status(404).json({ message: "Không tìm thấy lịch trình" });
    }

    // Kiểm tra nếu đang cố khóa và lịch trình có du thuyền thì không cho phép
    if (isLocked && itinerary.yachtId) {
      return res.status(400).json({
        message: "Không thể khóa lịch trình vì đang có du thuyền được gán",
      });
    }

    // Nếu hợp lệ thì cập nhật trạng thái
    const updateFields = {
      isLocked,
      ...(isLocked && { status: "Cancelled" }),
    };

    const updatedItinerary = await LichTrinh.findByIdAndUpdate(id, updateFields, {
      new: true,
    });

    res.json(updatedItinerary);
  } catch (error) {
    console.error("Error updating lock status:", error);
    res.status(500).json({ message: "Lỗi khi cập nhật trạng thái khóa" });
  }
};