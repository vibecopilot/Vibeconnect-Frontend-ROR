
import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaCalendarAlt } from "react-icons/fa";

import {
  Calendar,
  dateFnsLocalizer,
} from "react-big-calendar";

import format from "date-fns/format";
import parse from "date-fns/parse";
import startOfWeek from "date-fns/startOfWeek";
import getDay from "date-fns/getDay";
import enUS from "date-fns/locale/en-US";

import "react-big-calendar/lib/css/react-big-calendar.css";

import { getCalendarBookings } from "../api";
import { getItemInLocalStorage } from "../utils/localStorage";
import SiteHeader from "../components/SiteHeader";

const locales = { "en-US": enUS };

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

// Parse API date without timezone conversion
const parseAPIDate = (date) => {
  if (!date) return null;

  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day);
};

const BookingCalendar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeSiteId, setActiveSiteId] = useState(
    () => getItemInLocalStorage("SITEID")
  );

  const [events, setEvents] = useState([]);
  const [showFilter, setShowFilter] = useState(false);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Calendar current visible date
  const [currentDate, setCurrentDate] = useState(new Date());

  const [loading, setLoading] = useState(false);

  const handleEventClick = (event) => {
    navigate(`/bookings/booking-details/${event.id}`);
  };

  // Format date for API: YYYY/MM/DD
  const formatDate = (date) => {
    if (!date) return "";

    const [year, month, day] = date.split("-");

    return `${year}/${month}/${day}`;
  };

  // Fetch bookings
  const fetchBookings = async (from = "", to = "") => {
    try {
      setLoading(true);

      const response = await getCalendarBookings(
        "amenity",
        from ? formatDate(from) : "",
        to ? formatDate(to) : "",
        activeSiteId
      );

      const bookings = response?.data?.bookings || [];

      const formattedEvents = bookings
        .map((booking) => {
          const startDate = parseAPIDate(booking.start);
          const endDate = parseAPIDate(booking.end);

          if (!startDate || !endDate) return null;

          // React Big Calendar uses exclusive end dates
          const calendarEndDate = new Date(endDate);
          calendarEndDate.setDate(calendarEndDate.getDate() + 1);

          return {
            id: booking.id,
            title: `${booking.title} - ${booking.booked_by}`,
            start: startDate,
            end: calendarEndDate,
            allDay: true,
            resource: booking,
          };
        })
        .filter(Boolean);

      setEvents(formattedEvents);

      // Navigate to the filtered start month
      if (from) {
        setCurrentDate(parseAPIDate(from));
      } else if (formattedEvents.length > 0) {
        setCurrentDate(formattedEvents[0].start);
      }

      console.log("Total bookings:", response?.data?.total_count);
      console.log("Formatted calendar events:", formattedEvents);

    } catch (error) {
      console.error("Error fetching calendar bookings:", error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch whenever site changes
  useEffect(() => {
    if (activeSiteId) {
      fetchBookings();
    }
  }, [activeSiteId]);

  // Apply date filter
  const handleApplyFilter = () => {
    if (!fromDate || !toDate) {
      alert("Please select both dates");
      return;
    }

    if (new Date(fromDate) > new Date(toDate)) {
      alert("End date should be greater than or equal to start date");
      return;
    }

    fetchBookings(fromDate, toDate);
  };

  // Reset filter
  const handleResetFilter = () => {
    setFromDate("");
    setToDate("");
    setCurrentDate(new Date());
    fetchBookings();
  };

  return (
    <section className="flex">
      <Navbar />

      <div className="w-full flex m-3 flex-col overflow-hidden">

        <SiteHeader
          onSiteChange={(id) => {
            setActiveSiteId(id);
            setEvents([]);
            setFromDate("");
            setToDate("");
            setCurrentDate(new Date());
          }}
        />

        {/* Tabs */}
        <div className="flex justify-center mb-4">
          <div className="flex items-center gap-4 bg-gray-200 px-6 py-2 rounded-full shadow-sm">

            <Link
              to="/bookings"
              className={`px-4 py-1 rounded-full ${
                location.pathname === "/bookings"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600"
              }`}
            >
              Workspace Bookings
            </Link>

            <Link
              to="/bookings/calendar"
              className={`p-2 rounded-md ${
                location.pathname === "/bookings/calendar"
                  ? "bg-white shadow-sm"
                  : ""
              }`}
            >
              <FaCalendarAlt size={16} />
            </Link>

          </div>
        </div>

        {/* Header */}
        <div className="flex justify-between items-center mb-4">

          <h2 className="text-xl font-semibold">
            Workspace Calendar
          </h2>

          <button
            onClick={() => setShowFilter(!showFilter)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md"
          >
            Filter
          </button>

        </div>

        {/* Date Filters */}
        {showFilter && (
          <div className="flex flex-wrap items-end gap-4 mb-4 bg-gray-100 p-4 rounded">

            <div>
              <label className="text-sm font-medium block mb-1">
                Start Date
              </label>

              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="border p-2 rounded-md"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">
                End Date
              </label>

              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="border p-2 rounded-md"
              />
            </div>

            <div className="flex items-center gap-3">

              <button
                onClick={handleApplyFilter}
                disabled={loading}
                className="bg-green-600 text-white px-4 py-2 rounded-md disabled:opacity-50"
              >
                {loading ? "Loading..." : "Apply"}
              </button>

              <button
                onClick={handleResetFilter}
                disabled={loading}
                className="bg-gray-500 text-white px-4 py-2 rounded-md disabled:opacity-50"
              >
                Reset
              </button>

            </div>

          </div>
        )}

        {/* Booking Count */}
        <div className="mb-2 text-sm text-gray-600">
          Total Bookings: {events.length}
        </div>

        {/* Calendar */}
        <div style={{ height: 600, position: "relative" }}>

          <Calendar
            localizer={localizer}
            events={events}
            date={currentDate}
            onNavigate={(date) => setCurrentDate(date)}
            startAccessor="start"
            endAccessor="end"
            tooltipAccessor="title"
            style={{ height: "100%" }}
            onSelectEvent={handleEventClick}
            views={["month", "week", "day", "agenda"]}
            eventPropGetter={(event) => ({
              style: {
                backgroundColor:
                  event.resource?.colors || "#2563eb",
                borderRadius: "6px",
                color: "white",
                border: "none",
                padding: "2px 4px",
              },
            })}
          />

          {loading && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10">
              <p className="text-blue-600 font-medium">
                Loading bookings...
              </p>
            </div>
          )}

          {/* {!loading && events.length === 0 && (
            <div className="text-center text-gray-500 mt-3">
              No bookings found for the selected date range.
            </div>
          )} */}

        </div>

      </div>
    </section>
  );
};

export default BookingCalendar;
