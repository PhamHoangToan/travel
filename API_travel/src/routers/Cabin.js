import express from 'express';
import multer from 'multer';
import path from "path";
import {
  createCabin,
  getAllCabins,
  getCabinById,
  updateCabin,
  lockCabin,
  uploadCabinImage,
  searchCabins,
  addReview,
  updateStatus,
  getCabinsByYacht,
  getAvailableCabins,
 authenticateToken,getCabinSchedule
} from '../controllers/Cabin';
import { auth } from '../middleware/authenticateToken';
const uploads = multer();

//import upload from "../middleware/upload";
const router = express.Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/"); // Directory to save uploaded files
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname); // Extract file extension
        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    },
});

// File filter to validate file types (optional)
const fileFilter = (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif","image/jfif"];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true); // Accept file
    } else {
        cb(new Error("Invalid file type. Only JPEG, PNG, and GIF are allowed."), false); // Reject file
    }
};

// Multer upload configuration
export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // Limit file size to 5MB
    fileFilter,
});


// CRUD routes
router.post("/cabin", upload.array("images", 5), createCabin); 
router.get('/cabin',authenticateToken, getAllCabins);
router.get('/cabin/search', searchCabins);
router.get('/cabin/:id', getCabinById);
router.put('/cabin/:id',upload.array('images'), updateCabin);


router.delete('/cabin/:id', lockCabin);

// Upload image
router.post('/cabin/:id/upload', upload.single('image'), uploadCabinImage);

// Add review
router.post('/cabin/:id/review', addReview);

// Update status
router.patch('/cabin/:id/status', updateStatus);

// Get cabins by yacht ID
router.get('/cabin/yacht/:yachtId', getCabinsByYacht);
router.get('/availableCabin', getAvailableCabins);
router.get('/cabins/:cabinId/schedule', auth, getCabinSchedule);
export default router;
