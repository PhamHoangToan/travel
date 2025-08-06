// routes/tourRoutes.js
import express from 'express';
import {upload} from '../middleware/upload.js';
import {
  createTour,
  getAllTours,
  getTourById,
  updateTour,
  deleteTour,
  getToursByTransportCompany,
  updateTourStatus,
   getToursByDestination,
    getCitiesWithTours,
    getToursByCityName,authenticateToken, getRandomTours,
    toggleTourLock
} from '../controllers/Tour.js';

const router = express.Router();
router.get('/destinations/with-tour', getCitiesWithTours);
router.get('/tours/random', getRandomTours);
router.post('/tour', upload.single('image'),authenticateToken, createTour);
router.get('/tour', authenticateToken, getAllTours);
router.get('/tour/:id', getTourById);
router.put('/tour/:id', upload.single('image'), updateTour);
router.delete('/tour/:id', deleteTour);
router.get('/tour/transport-company/:transportCompanyId', getToursByTransportCompany);
router.patch('/tour/:id/status', updateTourStatus);
router.get('/tour/destination/:destinationId', getToursByDestination);
router.put("/tour/:id/lock", toggleTourLock);
router.get('/tour/by-city/:cityName', getToursByCityName);
export default router;
