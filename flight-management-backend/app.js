const express = require('express');
const cors = require('cors');
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/flights', require('./routes/flightRoutes'));
app.use('/api/passengers', require('./routes/passengerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use("/uploads", express.static("uploads"));
module.exports = app;
