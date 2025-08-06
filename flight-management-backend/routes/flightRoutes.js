const express = require('express');
const router = express.Router();
const {
  addFlight,
  getAllFlights,
  getFlightById,
  updateFlight,
  deleteFlight,
  searchFlights,
  getFlightDetails,
  getReturnFlights,
  upload
} = require('../controllers/flightController');

router.post(
  '/',
  upload.fields([
    { name: 'flightImage', maxCount: 1 },
    { name: 'seatImages' } // multiple seat images
  ]),
  addFlight
);

router.get('/return-flights/:destination/:departure', getReturnFlights);
router.get('/search/flights', searchFlights);
router.get('/', getAllFlights);
router.get('/:id', getFlightById);
router.put('/:id', updateFlight);
router.delete('/:id', deleteFlight);
router.get('/:flightId/seats', getFlightDetails);

module.exports = router;
