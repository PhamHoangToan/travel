const express = require('express');
const router = express.Router();
const {
  createPassenger,
  getAllPassengers,
  getPassengerById,
  updatePassenger,
  deletePassenger
} = require('../controllers/passengerController');

router.post('/', createPassenger);
router.get('/', getAllPassengers);
router.get('/:id', getPassengerById);
router.put('/:id', updatePassenger);
router.delete('/:id', deletePassenger);

module.exports = router;
