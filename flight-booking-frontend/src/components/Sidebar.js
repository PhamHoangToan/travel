// src/components/Sidebar.js
import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FaTachometerAlt, FaPlaneDeparture, FaClipboardList, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import '../App.css';

const Sidebar = () => {
  // Tạo state để điều khiển việc mở/đóng dropdown
  const [isFlightsOpen, setIsFlightsOpen] = useState(false);

  const toggleFlightsMenu = () => {
    setIsFlightsOpen(!isFlightsOpen); // Đổi trạng thái giữa mở và đóng dropdown
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-container">
        <div>
          <h2 className="sidebar-title">✈️ Flight Admin</h2>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
              <FaTachometerAlt /> Dashboard
            </NavLink>

            {/* Mục Flights có dropdown */}
            <div className="sidebar-dropdown">
              <NavLink 
                to="#" 
                className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}
                onClick={toggleFlightsMenu}
              >
                <FaPlaneDeparture /> Flights
                {isFlightsOpen ? <FaChevronUp /> : <FaChevronDown />} {/* Chuyển icon lên/xuống */}
              </NavLink>
              {isFlightsOpen && (
                
                <div className="sidebar-dropdown-menu">
                    <NavLink to="/flights" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
                    List Flight
                  </NavLink>
                  <NavLink to="/flights/add" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
                    Add Flight
                  </NavLink>
                  {/* Thêm các mục khác nếu cần */}
                </div>
              )}
            </div>

            <NavLink to="/bookings" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
              <FaClipboardList /> Bookings
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-footer">
          © {new Date().getFullYear()} Flight System
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
