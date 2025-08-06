import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  Calendar,
  Star,
  BedDouble,
  Bus,
  CheckCircle,
  Users,
  Briefcase,
  Hotel,
  Ship,
  Map,
  UserCog,
  Settings,
  ListOrdered,
  Tags,
  Car,
  CalendarCheck,
  ClipboardList,
  MapPin,
  Newspaper,
  Landmark,
  
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export default function Sidebar() {
  const location = useLocation();
  const role = localStorage.getItem("role");

  const menuItems: {
    label: string;
    Icon: LucideIcon;
    path: string;
    roles: string[]; // ✅ Thêm roles cho mỗi mục
  }[] = [
    { label: "Home", Icon: Home, path: "/", roles: ["admin", "hotelOwner", "yachtOwner","transportAgency"] },
    { label: "All Trips", Icon: Calendar, path: "/all-trips", roles: ["admin"] },
    { label: "Travels", Icon: Star, path: "/travels", roles: ["admin"] },

    { label: "Rooms", Icon: BedDouble, path: "/rooms", roles: ["hotelOwner"] },
    { label: "Hotel", Icon: Hotel, path: "/manage-hotel", roles: ["hotelOwner"] },
    { label: "Approve Bookings", Icon: CheckCircle, path: "/approve-bookings", roles: ["hotelOwner"] },
    { label: "Manage Customers", Icon: Users, path: "/manage-customers", roles: ["admin"] },
    { label: "Manage Hotel Owners", Icon: Briefcase, path: "/manage-hotel-owners", roles: ["admin"] },
    { label: "Manage Service", Icon: Settings, path: "/manage-service", roles: ["hotelOwner"] },
    { label: "View booked tickets", Icon: ListOrdered, path: "/View-booked-tickets", roles: ["admin"] },
    { label: "Manage promotion", Icon: Tags, path: "/Manage-promotion", roles: ["admin", "hotelOwner", "yachtOwner"] },

    { label: "Cabins", Icon: BedDouble, path: "/cabins", roles: ["yachtOwner"] },
    { label: "Yachts", Icon: Ship, path: "/yacht", roles: ["yachtOwner"] },
    { label: "Itinerarys", Icon: Map, path: "/itinerary", roles: ["yachtOwner"] },
    { label: "YachtOwner", Icon: UserCog, path: "/yacht-owner", roles: ["admin"] },
    { label: "Booking Cabin", Icon: UserCog, path: "/booking-cabin", roles: ["yachtOwner"] },
      { label: "Manage Agency Owners", Icon: Users, path: "/manage-agency-owners", roles: ["admin"] },
  { label: "Manage Car", Icon: Car, path: "/manage-car", roles: ["transportAgency"] },
  { label: "Booking Car", Icon: CalendarCheck, path: "/booking-car", roles: ["transportAgency"] },
  { label: "Tour", Icon: Map, path: "/tour", roles: ["transportAgency"] },
  { label: "Tour Option", Icon: Settings, path: "/option-tour", roles: ["transportAgency"] },
  { label: "Booking Tour", Icon: ClipboardList, path: "/booking-tour", roles: ["transportAgency"] },
  { label: "Destination Management", Icon: MapPin, path: "/destination-management", roles: ["transportAgency"] },
{ label: "TinTuc Management", Icon: Newspaper, path: "/TinTuc-management", roles: ["admin"] },
{ label: "ThanhPho Management", Icon: Landmark, path: "/ThanhPho-management", roles: ["admin"] }

  ];

  const filteredMenuItems = menuItems.filter(item =>
    item.roles.includes(role || "")
  );

  return (
    <aside className="w-64 bg-white shadow-lg flex flex-col h-screen">
      <div className="p-6 flex-1 overflow-y-auto">
        <div className="flex items-center mb-6 text-orange-500 text-2xl font-bold">
          🛄 Tripit
        </div>
        <button className="bg-blue-600 text-white w-full py-2 rounded-xl mb-6 hover:bg-blue-700">
          + New Trip
        </button>
        <nav className="space-y-2">
          {filteredMenuItems.map(({ label, Icon, path }, idx) => (
            <Link
              key={idx}
              to={path}
              className={`flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-100 ${
                location.pathname === path ? "bg-gray-200 font-semibold" : ""
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
      <div className="p-4 text-gray-500 text-sm">Support</div>
    </aside>
  );
}
