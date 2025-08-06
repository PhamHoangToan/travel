import express from 'express';
import { facebookLogin, googleLoginKH } from '../controllers/authController.js';

const router = express.Router();

router.post('/auth/facebook-login', facebookLogin);
router.post('/auth/google-login', googleLoginKH);
export default router;
