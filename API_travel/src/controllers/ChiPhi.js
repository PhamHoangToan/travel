import ChiPhi from '../model/ChiPhi.js';

export const createChiPhi = async (req, res) => {
  try {
    const chiPhi = await ChiPhi.create(req.body);
    res.status(201).json(chiPhi);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getAllChiPhis = async (req, res) => {
  try {
    const chiPhis = await ChiPhi.find().populate('tourId');
    res.status(200).json(chiPhis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getChiPhiById = async (req, res) => {
  try {
    const chiPhi = await ChiPhi.findById(req.params.id).populate('tourId');
    if (!chiPhi) return res.status(404).json({ error: 'Chi phí không tồn tại' });
    res.status(200).json(chiPhi);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateChiPhi = async (req, res) => {
  try {
    const chiPhi = await ChiPhi.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!chiPhi) return res.status(404).json({ error: 'Chi phí không tồn tại' });
    res.status(200).json(chiPhi);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteChiPhi = async (req, res) => {
  try {
    const chiPhi = await ChiPhi.findByIdAndUpdate(
      req.params.id,
      { isLocked: true },
      { new: true }
    );

    if (!chiPhi) {
      return res.status(404).json({ error: 'Chi phí không tồn tại' });
    }

    res.status(200).json({ message: 'Đã khóa chi phí thành công' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const getChiPhisByTourId = async (req, res) => {
  try {
    const chiPhis = await ChiPhi.find({ tourId: req.params.tourId });
    res.status(200).json(chiPhis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateChiPhiStatus = async (req, res) => {
  try {
    const chiPhi = await ChiPhi.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!chiPhi) return res.status(404).json({ error: 'Chi phí không tồn tại' });
    res.status(200).json(chiPhi);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
