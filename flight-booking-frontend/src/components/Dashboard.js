import React from 'react';
import '../App.css';

const Dashboard = () => {
  return (
    <div className="dashboard-container">
      <h2 className="dashboard-title">📊 Dashboard Overview</h2>

      <div className="dashboard-stats">
        <div className="stat-card blue">
          <h3>Total Flights</h3>
          <p>128</p>
        </div>

        <div className="stat-card green">
          <h3>Bookings</h3>
          <p>45</p>
        </div>

        <div className="stat-card yellow">
          <h3>Revenue</h3>
          <p>$12,400</p>
        </div>
      </div>

      <p className="dashboard-note">
        Use the sidebar to navigate through flights, bookings, and more. Welcome aboard!
      </p>
    </div>
  );
};

export default Dashboard;
