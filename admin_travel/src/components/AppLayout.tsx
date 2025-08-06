// src/components/AppLayout.tsx
import React from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import TripOverview from "./TripOverview";
import TripDetails from "./TripDetails";
import TodoList from "./TodoList";
import MapView from "./MapView";
import Timeline from "./Timeline";
import HotelOwnerManagement from "./HotelManagement";
import RoomTypeManagement from "./RoomTypeManagement";
import CustomerManagement from "./CustomerManagement";
import BookingList from "./Booking";
import HotelManagement from "./Hotel";
import { Routes, Route } from "react-router-dom";
import ServiceManagement from "./ServiceManagement";
import FlightBookingList from "./FlightBooking";
import ManagePromotion from "./ManagePromotion";
import CabinManagement from "./CabinManagement";
import YachtManagement from "./CruiseManagement";
import ItineraryManagement from "./ItineraryManagement";
import YachtOwnerManagement from "./YachtOwnerManagement";
import CabinBookingList from "./CabinBooking";
import DonViVanChuyenManagement from "./DonViVanChuyenManagement";
import CarManagement from "./CarManagement";
import CarBookingList from "./CarBookingList";
import TourManagement from "./TourManagement";
import TourOptionManagement from "./TourOptionManagement";
import TourBookingList from "./TourBookingList";
import TourBookingCharts from "./TourBookingCharts";
import DestinationManagement from "./DestinationManagement";
import TinTucManagement from "./TinTucManagement";
import ThanhPhoManagement from "./ThanhPhoManagement";

const NoAccess = () => (
  <div className="text-center text-red-600 font-semibold text-lg">
    ⚠️ Bạn không có quyền truy cập chức năng này.
  </div>
);

const AppLayout: React.FC = () => {
  const role = localStorage.getItem("role");

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 p-6 overflow-auto">
          <Routes>
            <Route
              path="/"
              element={
                <div className="grid grid-cols-12 gap-6">
                  {/* Left section: col-span-8 */}
                  <div className="col-span-8 space-y-6">
                    <TripOverview />

                    {/* TourBookingCharts chiếm toàn bộ chiều ngang bên trái */}
                    <div>
                      <TourBookingCharts />
                    </div>

                    <TodoList />
                  </div>

                  {/* Right section: col-span-4 */}
                  <div className="col-span-4 space-y-6">
                    <Timeline />

                    {/* MapView nằm dưới Timeline */}
                    <MapView />
                  </div>
                </div>
              }
            />

            {/* Admin routes */}
            <Route
              path="/manage-hotel-owners"
              element={
                role === "admin" ? <HotelOwnerManagement /> : <NoAccess />
              }
            />
            <Route
              path="/manage-customers"
              element={role === "admin" ? <CustomerManagement /> : <NoAccess />}
            />
            <Route
              path="/View-booked-tickets"
              element={role === "admin" ? <FlightBookingList /> : <NoAccess />}
            />
            <Route
  path="/Manage-promotion"
  element={
    role === "admin" || role === "hotelOwner" || role === "yachtOwner" ? (
      <ManagePromotion />
    ) : (
      <NoAccess />
    )
  }
/>

            <Route
              path="/yacht-owner"
              element={
                role === "admin" ? <YachtOwnerManagement /> : <NoAccess />
              }
            />
            <Route
              path="/manage-agency-owners"
              element={
                role === "admin" ? <DonViVanChuyenManagement /> : <NoAccess />
              }
            />

             <Route
              path="/TinTuc-management"
              element={
                role === "admin" ? <TinTucManagement /> : <NoAccess />
              }
            />
             <Route
              path="/ThanhPho-management"
              element={
                role === "admin" ? <ThanhPhoManagement /> : <NoAccess />
              }
            />
            {/* Hotel Owner routes */}
            <Route
              path="/manage-hotel"
              element={
                role === "hotelOwner" ? <HotelManagement /> : <NoAccess />
              }
            />

            <Route
              path="/manage-service"
              element={
                role === "hotelOwner" ? <ServiceManagement /> : <NoAccess />
              }
            />
            <Route
              path="/rooms"
              element={
                role === "hotelOwner" ? <RoomTypeManagement /> : <NoAccess />
              }
            />
            <Route
              path="/approve-bookings"
              element={role === "hotelOwner" ? <BookingList /> : <NoAccess />}
            />
            {/* Yatch Owner routes */}
            <Route
              path="/cabins"
              element={
                role === "yachtOwner" ? <CabinManagement /> : <NoAccess />
              }
            />
            <Route
              path="/yacht"
              element={
                role === "yachtOwner" ? <YachtManagement /> : <NoAccess />
              }
            />
            <Route
              path="/itinerary"
              element={
                role === "yachtOwner" ? <ItineraryManagement /> : <NoAccess />
              }
            />
            <Route
              path="/booking-cabin"
              element={
                role === "yachtOwner" ? <CabinBookingList /> : <NoAccess />
              }
            />

            {/* transportAgency Owner routes */}
            <Route
              path="/manage-car"
              element={
                role === "transportAgency" ? <CarManagement /> : <NoAccess />
              }
            />
            <Route
              path="/booking-car"
              element={
                role === "transportAgency" ? <CarBookingList /> : <NoAccess />
              }
            />

            <Route
              path="/tour"
              element={
                role === "transportAgency" ? <TourManagement /> : <NoAccess />
              }
            />
            <Route
              path="/option-tour"
              element={
                role === "transportAgency" ? (
                  <TourOptionManagement />
                ) : (
                  <NoAccess />
                )
              }
            />
            <Route
              path="/booking-tour"
              element={
                role === "transportAgency" ? <TourBookingList /> : <NoAccess />
              }
            />
             <Route
              path="/destination-management"
              element={
                role === "transportAgency" ? <DestinationManagement /> : <NoAccess />
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
