import express from 'express';
import {
  createItineraryTemplate,
  getAllItineraryTemplates,
  getItineraryTemplateById,
  updateItineraryTemplate,
  deleteItineraryTemplate
} from '../controllers/itineraryTemplateController.js';

const router = express.Router();

// Tạo mới
router.post('/', createItineraryTemplate);

// Lấy danh sách
router.get('/', getAllItineraryTemplates);

// Lấy theo ID
router.get('/:id', getItineraryTemplateById);

// Cập nhật theo ID
router.put('/:id', updateItineraryTemplate);

// Xóa theo ID
router.delete('/:id', deleteItineraryTemplate);

export default router;
