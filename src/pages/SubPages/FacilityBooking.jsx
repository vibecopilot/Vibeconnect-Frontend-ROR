import React, { useEffect, useState } from "react";
import Collapsible from "react-collapsible";
import CustomTrigger from "../../containers/CustomTrigger";
import SeatTimeSlot, { initialSelectedTimes } from "./SeatTimeSlot";
import Select from "react-select";
import {
  getAllUnits,
  getAssignedTo,
  getFacilitySlots,
  getFacitilitySetup,
  getLogin,
  getSetupUsers,
  getSiteData,
  getAmenityPriceQuote,
  postAmenitiesBooking,
  createAmenityPaymentOrder,
  verifyAmenityPayment,
} from "../../api";
import { useSelector } from "react-redux";
import Navbar from "../../components/Navbar";
import { FaCheck } from "react-icons/fa";
import { getItemInLocalStorage } from "../../utils/localStorage";
import { error } from "highcharts";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { MdClose } from "react-icons/md";
import { openRazorpayCheckout } from "../../utils/razorpay";
import { formatMinutes, rupees } from "../../utils/blockPricing";
const FacilityBooking = () => {
  const navigate = useNavigate();
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const formattedDate = `${year}-${month}-${day}`;
  const [selectedSlot, setSelectedSlot] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedSlotIds, setSelectedSlotIds] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTermOpen, setIsTermOpen] = useState(false);
  const [time, setTime] = useState("");
  const [date, setDate] = useState(formattedDate);
  const [facility, setFacility] = useState("");
  const [userOptions, setUserOptions] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [terms, setTerms] = useState("No terms available.");
  const [gstNo, setGstNo] = useState(null);
  const [amountt, setAmountt] = useState("");
  const [subFacilities, setSubFacilities] = useState([]);
  const [priceQuote, setPriceQuote] = useState(null);
  const [cancellationPolicy, setCancellationPolicy] = useState(
    "No cancellation policy available."
  );
  const [paymentMode, setPaymentMode] = useState("post");
  const siteId = getItemInLocalStorage("SITEID");
  const [formData, setFormData] = useState({
    amenity_id: "",
    amenity_slot_id: "",
    user_id: "",
    booking_date: "",
    site_id: siteId,
    amount: "",
    // GST percentage configured in Setup > Workspace Booking (not the GSTIN).
    gst: 0,
    member_adult: 0,
    guest_adult: 0,
    no_of_members: 0,
    no_of_guests: 0,
    payment_mode: "post",
    min_people: 0,
    max_people: 0,
  });

  const [paymentMethods, setPaymentMethods] = useState({
    postpaid: false,
    prepaid: false,
    pay_on_facility: false,
    complimentary: false,
  });

  const paymentMethodMap = {
    post: "postpaid",
    pre: "prepaid",
    facility: "pay_on_facility",
    complimentary: "complimentary",
    online: "online",
  };

  const handlePaymentChange = (mode, { silent = false } = {}) => {
    const key = paymentMethodMap[mode];
    if (!paymentMethods[key]) {
      if (!silent) {
        alert(
          `${mode.charAt(0).toUpperCase() + mode.slice(1)
          } is not available for this facility`
        );
      }
      return;
    }
    setPaymentMode(mode);
    setFormData((prev) => ({ ...prev, payment_mode: mode }));
  };

  useEffect(() => {
    if (!paymentMethods || !paymentMethodMap) return;

    const priorityOrder = ["online", "post", "pre", "facility", "complimentary"];

    for (const mode of priorityOrder) {
      const key = paymentMethodMap[mode];
      if (paymentMethods[key]) {
        handlePaymentChange(mode, { silent: true });
        break;
      }
    }
  }, [paymentMethods]);

  const [units, setUnits] = useState([]);

  const [prices, setPrices] = useState({
    member_price_adult: 0,
    guest_price_adult: 0,
  });


  const fetchUnits = async () => {
    try {
      const response = await getAllUnits();
      setUnits(response.data);
    } catch (error) {
      console.error("Error fetching units:", error);
    }
  };

  const maxSlots =
    facility?.consecutive_slot_allowed && Number(facility?.max_slots) > 0
      ? Number(facility.max_slots)
      : 1;

  const perSlotAmount = (facility, formData) => {
    if (Number(facility?.fixed_amount) > 0) {
      return Number(facility.fixed_amount);
    }
    return (
      (Number(formData?.member_adult) || 0) * (Number(facility?.member_price_adult) || 0) +
      (Number(formData?.member_child) || 0) * (Number(facility?.member_price_child) || 0) +
      (Number(formData?.guest_adult) || 0) * (Number(facility?.guest_price_adult) || 0) +
      (Number(formData?.guest_child) || 0) * (Number(facility?.guest_price_child) || 0)
    );
  };

  const calculateBookingAmount = (facility, formData) => {
    const slotCount = Math.max(selectedSlotIds.length, 1);
    const subtotal = perSlotAmount(facility, formData) * slotCount;
    const taxAmount = (subtotal * (Number(facility?.gst_no) || 0)) / 100;
    return Math.round((subtotal + taxAmount) * 100) / 100;
  };

  const slotPosition = (slot) =>
    slot.position !== undefined ? slot.position : slots.findIndex((s) => s.id === slot.id);

  const handleSlotToggle = (slot) => {
    const byId = (id) => slots.find((s) => s.id === id);
    const selected = selectedSlotIds.map(byId).filter(Boolean);
    const positions = selected.map(slotPosition);
    const pos = slotPosition(slot);
    const minPos = Math.min(...positions);
    const maxPos = Math.max(...positions);
    let next;

    if (selectedSlotIds.includes(slot.id)) {
      if (pos === minPos || pos === maxPos) {
        next = selectedSlotIds.filter((id) => id !== slot.id);
      } else {
        next = [slot.id];
      }
    } else if (selected.length === 0) {
      next = [slot.id];
    } else if ((pos === minPos - 1 || pos === maxPos + 1) && selected.length < maxSlots) {
      next = [...selectedSlotIds, slot.id];
    } else if (pos === minPos - 1 || pos === maxPos + 1) {
      toast.error(`You can select up to ${maxSlots} consecutive slot(s)`);
      return;
    } else {
      next = [slot.id];
    }

    next = [...next].sort((a, b) => slotPosition(byId(a)) - slotPosition(byId(b)));
    setSelectedSlotIds(next);
    setFormData((prevData) => ({ ...prevData, amenity_slot_id: next[0] || "" }));
  };

  useEffect(() => {
    fetchFacilities();
    if (!formData.booking_date) {
      setFormData((prevData) => ({
        ...prevData,
        booking_date: today,
      }));
    }
    fetchUsers();
    fetchUnits();
  }, []);

  const isBlockPricing = !!facility?.block_pricing;

  useEffect(() => {
    if (isBlockPricing) return;
    const bookingAmount = calculateBookingAmount(facility, formData);
    setAmountt(bookingAmount);
  }, [facility, formData, selectedSlotIds]);

  useEffect(() => {
    if (!isBlockPricing || selectedSlotIds.length === 0) {
      setPriceQuote(null);
      if (isBlockPricing) setAmountt("");
      return;
    }
    let cancelled = false;
    getAmenityPriceQuote(facility.id, selectedSlotIds)
      .then((response) => {
        if (cancelled) return;
        setPriceQuote(response.data);
        setAmountt(response.data.total);
      })
      .catch((err) => {
        if (cancelled) return;
        setPriceQuote(null);
        setAmountt("");
        toast.error(err?.response?.data?.error || "Could not calculate the price");
      });
    return () => {
      cancelled = true;
    };
  }, [isBlockPricing, facility?.id, selectedSlotIds]);

  useEffect(() => {
    setSelectedSlotIds([]);
  }, [formData.amenity_id, formData.booking_date]);

  const calculateGST = (amount, gstNo) => {
    return (amount * gstNo) / 100;
  };

  const fetchFacilities = async () => {
    try {
      const response = await getFacitilitySetup();

      setFacilities(response.data.amenities);
    } catch (error) {
      console.log("Error Fetching facilities", error);
    }
  };


  const formatTime = (hr, min) => {
    const safeMin = min ?? 0;
    return `${hr}:${safeMin.toString().padStart(2, "0")}`;
  };

  const fetchSlotsForFacility = async (facilityId, selectedDate) => {
    try {
      const response = await getFacilitySlots(facilityId, selectedDate);

      if (response?.data?.slots) {
        const now = new Date();
        const selectedDt = new Date(selectedDate);

        const isToday =
          selectedDt.toDateString() === now.toDateString();

        const currentHr = now.getHours();
        const currentMin = now.getMinutes();

        // 👉 Get selected facility
        const selectedFacility = facilities.find(
          (f) => f.id === parseInt(facilityId)
        );

        // 👉 Get day of week (0 = Sunday)
        const dayOfWeek = selectedDt.getDay();

        // 👉 Find operational day config
        const operationalDay = selectedFacility?.operational_days?.find(
          (d) => d.day_of_week === dayOfWeek
        );

        // ❌ If facility closed that day
        if (!operationalDay || !operationalDay.is_active) {
          setSlots([]);
          return [];
        }

        // 👉 Convert operational times
        const [opStartHr, opStartMin] = operationalDay.start_time
          .split(":")
          .map(Number);

        const [opEndHr, opEndMin] = operationalDay.end_time
          .split(":")
          .map(Number);

        const formattedSlots = response.data.slots
          .filter((slot) => {
            // ✅ Filter by operational time
            const slotStart = slot.start_hr * 60 + (slot.start_min || 0);
            const opStart = opStartHr * 60 + opStartMin;
            const opEnd = opEndHr * 60 + opEndMin;

            if (slotStart < opStart || slotStart >= opEnd) {
              return false;
            }

            // ✅ Filter past slots (today only)
            if (isToday) {
              return (
                slot.start_hr > currentHr ||
                (slot.start_hr === currentHr &&
                  slot.start_min > currentMin)
              );
            }

            return true;
          })
          .map((slot) => ({
            ...slot,
            slot_str: `${formatTime(
              slot.start_hr,
              slot.start_min
            )} to ${formatTime(slot.end_hr, slot.end_min)}`,
          }));

        setSlots(formattedSlots);

        return formattedSlots;
      } else {
        setSlots([]);
        return [];
      }
    } catch (error) {
      console.error(error);
      setSlots([]);
      return [];
    }
  };

  const [testFacility, setTestFacility] = useState([]);
  const fetchTermsPolicy = async (facilityId) => {
    try {
      const response = await getFacitilitySetup();
      if (response?.data) {
        const selectedFacility = response.data.amenities.find(
          (facility) => facility.id === parseInt(facilityId, 10)
        );
        setTestFacility(selectedFacility);

        setPaymentMethods({
          postpaid: selectedFacility.postpaid ?? false,
          prepaid: selectedFacility.prepaid ?? false,
          pay_on_facility: selectedFacility.pay_on_facility ?? false,
          complimentary: selectedFacility.complimentary ?? "",
          online: selectedFacility.online_payment_enabled ?? false,
        });

        const newPrices = {
          member_price_adult: selectedFacility.member_price_adult ?? 0,
          guest_price_adult: selectedFacility.guest_price_adult ?? 0,
        };

        setFormData((prevFormData) => ({
          ...prevFormData,
          gst: Number(selectedFacility.gst) || 0,
          prices: newPrices,
        }));

        setPrices((prevPrices) => {
          if (JSON.stringify(prevPrices) !== JSON.stringify(newPrices)) {
            return newPrices;
          }
          return prevPrices;
        });
        if (selectedFacility) {
          setTerms(selectedFacility.terms || "No terms available.");
          setCancellationPolicy(
            selectedFacility.cancellation_policy ||
            "No cancellation policy available."
          );
        } else {
          setTerms("No terms available.");
          setCancellationPolicy("No cancellation policy available.");
        }
      } else {
        setTerms("No terms available.");
        setCancellationPolicy("No cancellation policy available.");
      }
    } catch (error) {
      setTerms("Error loading terms.");
      setCancellationPolicy("Error loading cancellation policy.");
    }
  };


  const handleInputChange = (field, value) => {
    const updatedFormData = { ...formData, [field]: parseInt(value) || 0 };

    const totalPeople =
      updatedFormData.member_adult +
      updatedFormData.guest_adult;
    if (facility?.max_people && totalPeople > facility.max_people) {
      toast.error(
        `Total number of people (${totalPeople}) cannot exceed the maximum limit of ${facility.max_people} for this facility.`
      );
      return;
    }

    if (
      facility?.min_people &&
      totalPeople < facility.min_people &&
      totalPeople > 0
    ) {
      toast.error(
        `Total number of people (${totalPeople}) must be at least ${facility.min_people} for this facility.`
      );
    }

    const memberTotal =
      updatedFormData.member_adult * prices.member_price_adult;
    //+ updatedFormData.member_child * prices.member_price_child;
    const guestTotal = updatedFormData.guest_adult * prices.guest_price_adult;
    //  + updatedFormData.guest_child * prices.guest_price_child;
    // const tenantTotal =
    //   updatedFormData.tenant_adult * prices.tenant_price_adult;
    //   + updatedFormData.tenant_child * prices.tenant_price_child;
    const totalBeforeTax = memberTotal + guestTotal; //+ tenantTotal;
    // Assuming `tax_no` comes from the fetched data (e.g., tax rate is 12%)
    const taxAmount = calculateGST(totalBeforeTax, formData.gst || 0); // If no tax, use 0
    const finalAmount = totalBeforeTax + taxAmount;
    // Update formData and the total amount
    setFormData({
      ...updatedFormData,
      amount: finalAmount,
      tax: taxAmount, // Store the calculated tax in formData for reference
    });
  };

  const handleSlotChange = (e) => {
    const selectedSlotId = e.target.value;
    setSelectedSlot(selectedSlotId); // Update selected slot state
    setFormData((prevData) => ({
      ...prevData,
      amenity_slot_id: selectedSlotId, // Update formData with selected slot
    }));
  };

  const formatDate = (dateObj) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleDateChange = async (e) => {
    const rawDate = e.target.value; // already in YYYY-MM-DD format

    setDate(rawDate); // ✅ directly use this (NO Date conversion)

    if (facility) {
      const slots = await fetchSlotsForFacility(facility.id, rawDate);

      if (!slots || slots.length === 0) {
        toast.error("This amenity cannot be booked today as it is a non-operational day. Kindly choose a working day.");
        setSlots([]);
        setDate("");
        setFormData((prevData) => ({
          ...prevData,
          booking_date: "",
        }));
        return;
      }

      setSlots(slots);
      setFormData((prevData) => ({
        ...prevData,
        booking_date: rawDate, // ✅ store same string
      }));
    }
  };

  const startRazorpayPayment = async (bookingId) => {
    const loadingToast = toast.loading("Opening payment gateway...");
    try {
      const orderResponse = await createAmenityPaymentOrder({
        amenity_id: facility.id,
        booking_id: bookingId,
      });
      const order = orderResponse?.data || {};
      toast.dismiss(loadingToast);

      await openRazorpayCheckout({
        key: order.razorpay_key,
        orderId: order.razorpay_order_id,
        amount: Number(order.amount || 0) / 100,
        currency: order.currency || "INR",
        name: facility.fac_name || "Workspace Booking",
        description: `Booking #${bookingId}`,
        notes: {
          amenity_id: facility.id,
          booking_id: bookingId,
        },
        onSuccess: async (response) => {
          try {
            await verifyAmenityPayment({
              amenity_id: facility.id,
              booking_id: bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success("Payment successful! Booking confirmed.");
          } catch (error) {
            console.error("Payment verification failed:", error);
            toast.error(
              error?.response?.data?.error ||
              "Payment verification failed. Your booking is pending payment."
            );
          } finally {
            navigate("/bookings");
          }
        },
        onDismiss: () => {
          toast.error("Payment cancelled. Your booking is pending payment.");
          navigate("/bookings");
        },
      });
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error("Unable to start online payment:", error);
      toast.error(
        error?.response?.data?.error ||
        "Unable to start online payment. Your booking is pending payment."
      );
      navigate("/bookings");
    }
  };

  const postBookFacility = async () => {
    // const toastId = toast.loading("Facility Booking, please wait...");
    if (isSubmitting) return; // guard against duplicate bookings from a double-click/second tap while the first submit is still in flight

    const postData = new FormData();
    const today = new Date();
    const selectedDate = new Date(formData.booking_date);
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    if (!formData.user_id) {
      toast.error("Username is required!");
      return;
    } else if (!formData.amenity_id) {
      toast.error("Facility name is required!");
      return;
    } else if (selectedDate < today) {
      toast.error("Booking date cannot be in the past.");
      return;
    } else if (formData.member_adult <= 0 && formData.guest_adult <= 0) {
      toast.error("At least one member or guest must be added.");
      return;
    }
    if (Array.isArray(slots) && slots.length > 0 && selectedSlotIds.length === 0) {
      toast.error("Please select a slot for this facility.");
      return;
    }
    if (isBlockPricing && !priceQuote) {
      toast.error("Please wait for the price to be calculated.");
      return;
    }

    const totalPeople =
      formData.member_adult +
      formData.guest_adult;
    if (facility?.max_people && totalPeople > facility.max_people) {
      toast.error(
        `Total number of people (${totalPeople}) cannot exceed the maximum limit of ${facility.max_people} for this facility.`
      );
      return;
    }

    if (facility?.min_people && totalPeople < facility.min_people) {
      toast.error(
        `Total number of people (${totalPeople}) must be at least ${facility.min_people} for this facility.`
      );
      return;
    }

    try {
      setIsSubmitting(true);
      postData.append("amenity_booking[site_id]", formData.site_id || "");
      postData.append("amenity_booking[user_id]", formData.user_id || "");
      postData.append("amenity_booking[amenity_id]", formData.amenity_id || "");
      postData.append(
        "amenity_booking[amenity_slot_id]",
        selectedSlotIds[0] || formData.amenity_slot_id || ""
      );
      selectedSlotIds.forEach((slotId) =>
        postData.append("amenity_booking[slot_ids][]", slotId)
      );
      postData.append(
        "amenity_booking[booking_date]",
        formData.booking_date || ""
      );
      postData.append(
        "amenity_booking[payment_mode]",
        paymentMode || formData.payment_mode || ""
      );
      postData.append("amenity_booking[amount]", amountt || "");
      postData.append(
        "amenity_booking[guest_adult]",
        formData.guest_adult || ""
      );
      postData.append(
        "amenity_booking[guest_child]",
        formData.guest_child || ""
      );
      postData.append(
        "amenity_booking[member_adult]",
        formData.member_adult || ""
      );
      postData.append(
        "amenity_booking[member_child]",
        formData.member_child || ""
      );
      for (const [key, value] of postData.entries()) {
        console.log(`${key}: ${value}`);
      }
      if (formData.sub_facility_id) {
        postData.append(
          "amenity_booking[sub_facility_id]",
          formData.sub_facility_id
        );
      }

      const willPayOnline =
        Boolean(facility?.online_payment_enabled ?? facility?.razorpay_enabled) &&
        (paymentMode === "online" || paymentMode === "pre") &&
        Number(amountt || formData.amount || 0) > 0;

      const response = await toast.promise(
        postAmenitiesBooking(postData),
        {
          loading: "Facility Booking, please wait...",
          success: willPayOnline
            ? "Booking created. Opening payment gateway..."
            : "Booking successful!",
          error: (err) =>
            err?.response?.data?.errors?.[0] ||
            "Booking Limit Exhausted - Do you want to request a waitlist spot?",
        }
      );

      const bookingId = response?.data?.booking_id;
      const shouldPayOnline = willPayOnline;

      if (shouldPayOnline && bookingId) {
        await startRazorpayPayment(bookingId);
      } else {
        navigate("/bookings");
      }
    } catch (error) {
      console.error("Error in booking:", error);
      // alert("Error in booking. Please try again.", error);
      // toast.error("Booking limit exhausted! for this week");
    } finally {
      setIsSubmitting(false);
    }
  };
  // console.log("uuu", units);
  const fetchUsers = async () => {
    try {
      const response = await getSetupUsers();

      const transformedUsers = response.data.map((user) => {
        const userSite = user?.user_sites?.[0];

        if (!userSite) {
          return {
            value: user.id,
            label: `${user.firstname} ${user.lastname} - Unknown Unit - ${user?.user_sites?.[0]?.ownership || "Unknown Ownership"
              }`,
          };
        }

        const unit = units.find((unit) => unit?.id === userSite?.unit_id);

        return {
          value: user.id,
          label: `${user.firstname} ${user.lastname} -${unit ? unit.building_name : "Unknown Unit"
            } - ${unit ? unit.name : "Unknown Unit"} - ${unit ? unit.floor_name : "Unknown Unit"
            }`,
        };
      });

      setUserOptions(transformedUsers);
    } catch (error) {
      console.error("Error fetching assigned users:", error);
    }
  };

  useEffect(() => { }, []);

  useEffect(() => {
    if (units.length > 0) {
      fetchUsers();
    }
  }, [units]);

  // console.log("facility", facility);

  const handleFacilityChange = (e) => {
    const selectedFacilityId = e.target.value;
    setSelectedSlot("");
    setSelectedSlotIds([]);

    const selectedFacility =
      facilities.find(
        (item) => String(item.id) === String(selectedFacilityId)
      ) || null;

    setFacility(selectedFacility);

    // Get active sub-facilities belonging to the selected main facility.
    const activeSubFacilities = (
      selectedFacility?.sub_facilities || []
    ).filter(
      (item) =>
        String(item.status || "").toLowerCase() === "active"
    );

    setSubFacilities(activeSubFacilities);

    fetchSlotsForFacility(selectedFacilityId, date);
    fetchTermsPolicy(selectedFacilityId);

    setFormData((prevData) => ({
      ...prevData,
      amenity_id: selectedFacilityId,
      sub_facility_id: "",
      amenity_slot_id: "",
    }));
  };

  const handleSelectChange = (e) => {
    const selectedUserId = e.target.value;
    setFormData((prevData) => ({
      ...prevData,
      user_id: selectedUserId,
    }));
  };

  const [searchText, setSearchText] = useState("");
  const [isDropdownOpen, setDropdownOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const filteredOptions = userOptions.filter((user) =>
    user.label.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleUserSelect = (value) => {
    const user = userOptions.find((option) => option.value === value);
    setFormData({ ...formData, user_id: value });
    setDropdownOpen(false);
    setSearchText(user.label);
  };

  const handleUserSelectObject = (user) => {
    setSelectedUser(setFormData({ ...formData, user_id: user.value }));
    setDropdownOpen(false);
    setSearchText(user.label);
  };

  const [searchFATerm, setSearchFATerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [facilityError, setFacilityError] = useState("");

  // console.log("Line 536 filters", facilities);
  const filteredFacilities = facilities.filter((facility) =>
    facility.fac_name.toLowerCase().includes(searchFATerm.toLowerCase())
  );
  const handleFacSelect = (facility) => {
    setSearchFATerm(facility.fac_name);
    setShowDropdown(false);
    handleFacilityChange({ target: { value: facility.id } });
  };

  useEffect(() => {
    if (searchFATerm && filteredFacilities.length === 0) {
      setFacilityError("No facilities match your search.");
    } else {
      setFacilityError("");
    }
  }, [searchFATerm, filteredFacilities]);

  const themeColor = useSelector((state) => state.theme.color);
  return (
    <section className="flex">
      <Navbar />
      <div className="flex-1 min-w-0 flex mx-3 flex-col overflow-hidden">
        <div className="flex flex-col items-center mb-10">
          <div className="md:border rounded-md w-full my-2">
            <h2
              style={{ background: themeColor }}
              className="text-xl p-2 rounded-md font-semibold text-center mb-4 text-white "
            >
              Book Facility
            </h2>
            <div className="grid grid-cols-4 gap-2">
              <div className="relative mt-3 p-2">
                <label htmlFor="facility" className="font-semibold">
                  Select Facility:
                </label>

                <input
                  type="text"
                  value={searchFATerm}
                  onChange={(e) => {
                    setSearchFATerm(e.target.value);
                    setShowDropdown(true); //Show dropdown while typing
                  }}
                  onFocus={() => setShowDropdown(true)} // Show dropdown on focus
                  onBlur={() => setTimeout(() => setShowDropdown(false), 100)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const matchedFacility = filteredFacilities.find((fac) =>
                        fac.fac_name
                          .toLowerCase()
                          .includes(searchFATerm.toLowerCase())
                      );
                      if (matchedFacility) {
                        handleFacSelect(matchedFacility); // Select first partial match
                      }
                    }
                  }}
                  className="border p-[6px] px-4 border-gray-500 rounded-md w-60"
                  placeholder="Search Facility"
                />
                {facilityError && (
                  <div className="text-red-500 text-sm mt-2">
                    {facilityError}
                  </div>
                )}
                {/* Dropdown */}
                {showDropdown && (
                  <div className="absolute z-10 mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-y-auto w-full">
                    {filteredFacilities.length > 0 ? (
                      filteredFacilities.map((facility) => (
                        <div
                          key={facility.id}
                          onMouseDown={() => handleFacSelect(facility)} // Handle selection
                          className="p-2 hover:bg-gray-100 cursor-pointer"
                        >
                          {facility.fac_name}
                        </div>
                      ))
                    ) : (
                      <div className="p-2 text-gray-500">No results found</div>
                    )}
                  </div>
                )}
              </div>

              {/* <div className="flex flex-col gap-1">
                <p className="font-semibold">Facility :</p>
                <select
                  className="border p-2 px-4 border-gray-500 rounded-md"
                  value={formData.facility}
                  onChange={handleFacilityChange}
                >
                  <option value="">Select Facility</option>
                  {facilities.map((facilityItem) => (
                    <option key={facilityItem.id} value={facilityItem.id}>
                      {facilityItem.fac_name}
                    </option>
                  ))}
                </select>
              </div> */}

              <div
                className="mt-3 relative p-2"
                onMouseLeave={() => setDropdownOpen(false)}
              >
                <label htmlFor="users" className="font-semibold">
                  Select User:
                </label>
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setDropdownOpen(true);
                  }}
                  onFocus={() => setDropdownOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const matchedUser = filteredOptions.find((user) =>
                        user.label
                          .toLowerCase()
                          .includes(searchText.toLowerCase())
                      );
                      if (matchedUser) {
                        // Passing full user object
                        handleUserSelectObject(matchedUser);
                      }
                    }
                  }}
                  placeholder="Search User"
                  className="border p-[6px] px-4 border-gray-500 rounded-md w-60"
                />
                {isDropdownOpen && (
                  <ul
                    role="listbox"
                    className="absolute left-0 top-full z-50 bg-white border border-gray-300 rounded-md mt-1 max-h-40 overflow-y-auto w-full shadow-md"
                  >
                    {filteredOptions.length > 0 ? (
                      filteredOptions.map((option) => (
                        <li
                          key={option.value}
                          role="option"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleUserSelect(option.value);
                          }}
                          className="p-2 hover:bg-gray-200 cursor-pointer"
                        >
                          {option.label}
                        </li>
                      ))
                    ) : (
                      <li className="p-2 text-gray-500">No results found</li>
                    )}
                  </ul>
                )}

              </div>

              {/* <div className="flex flex-col gap-1">
                <p className="font-semibold">User :</p>
                
                <select
                  className="border p-2 px-4 border-gray-500 rounded-md"
                  value={formData.user_id}
                  onChange={handleSelectChange}
                >
                  <option value="">Select User</option>
                  {userOptions.map((user, index) => (
                    <option key={index} value={user.value}>
                      {user.label}
                    </option>
                  ))}
                </select>
              </div> */}

              <div className="relative mt-3 p-2">
                <label htmlFor="bookingDate" className="font-semibold">
                  Select Date:
                </label>
                <input
                  type="date"
                  id="bookingDate"
                  name="bookingDate"
                  min={new Date().toISOString().split("T")[0]}
                  value={date} // Default to today's date
                  onChange={handleDateChange}
                  className="border p-[6px] px-4 border-gray-500 rounded-md w-60"
                />
              </div>
            </div>
          
            <div className="grid grid-cols-4 gap-2 mt-2 p-2">
              <div>
                  {facility && subFacilities.length > 0 && (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="sub_facility_id"
                    className="font-semibold"
                  >
                    Select Sub-Facility:
                  </label>

                  <select
                    id="sub_facility_id"
                    name="sub_facility_id"
                    className="border p-[6px] px-4 border-gray-500 rounded-md w-60"
                    value={formData.sub_facility_id}
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        sub_facility_id: e.target.value,
                      }))
                    }
                  >
                    <option value="">Select Sub-Facility</option>

                    {subFacilities.map((subFacility) => (
                      <option key={subFacility.id} value={subFacility.id}>
                        {subFacility.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              </div>
              {facility !== "" && Array.isArray(slots) && slots.length > 0 && (
                <div className="col-span-4 flex flex-col gap-2 mt-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold">
                      Select Slot{maxSlots > 1 ? "s" : ""} :
                    </p>
                    <p className="text-sm text-gray-500">
                      {maxSlots > 1
                        ? `Tap neighbouring slots to extend (max ${maxSlots})`
                        : "One slot per booking"}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                    {slots.map((slot) => {
                      const isSelected = selectedSlotIds.includes(slot.id);
                      return (
                        <button
                          type="button"
                          key={slot.id}
                          onClick={() => handleSlotToggle(slot)}
                          className={`w-full border px-2 py-2 rounded-md text-sm text-center transition-colors ${
                            isSelected
                              ? "bg-black text-white border-black"
                              : "border-gray-400 hover:bg-gray-100"
                          }`}
                        >
                          {slot.slot_str}
                        </button>
                      );
                    })}
                  </div>
                  {selectedSlotIds.length > 0 && (() => {
                    const chosen = slots.filter((s) => selectedSlotIds.includes(s.id));
                    const first = chosen[0];
                    const last = chosen[chosen.length - 1];
                    return (
                      <p className="text-sm font-medium">
                        Selected: {formatTime(first.start_hr, first.start_min)} – {formatTime(last.end_hr, last.end_min)} ({chosen.length} slot{chosen.length > 1 ? "s" : ""})
                      </p>
                    );
                  })()}
                </div>
              )}
            </div>
            <div className="my-2">
              <h2 className="border-b text-xl border-black font-semibold">
                Payment Mode
              </h2>
              {/* <div>
                <div className=" flex flex-col md:flex-row  items-center my-2 w-full">
                  {/* <p className="font-semibold">For :</p> 
                  <div className="flex gap-5 w-full mt-4">
                    <p
                      className={`border-2 p-1 px-6 border-black font-medium rounded-full cursor-pointer ${
                        paymentMode === "post" && "bg-black text-white"
                      }`}
                      onClick={() => handlePaymentChange("post")}
                    >
                      Post Paid
                    </p>
                    <p
                      className={`border-2 p-1 px-6 border-black font-medium rounded-full cursor-pointer ${
                        paymentMode === "pre" && "bg-black text-white"
                      }`}
                      onClick={() => handlePaymentChange("pre")}
                    >
                      Prepaid
                    </p>
                    <p
                      className={`border-2 p-1 px-6 border-black font-medium rounded-full cursor-pointer ${
                        paymentMode === "pay_on_facility"
                          ? "bg-black text-white"
                          : ""
                      }`}
                      onClick={() => handlePaymentChange("pay_on_facility")}
                    >
                      Pay on facility
                    </p>
                    <p
                      className={`border-2 p-1 px-6 border-black font-medium rounded-full cursor-pointer ${
                        paymentMode === "complimentary"
                          ? "bg-black text-white"
                          : ""
                      }`}
                      onClick={() => handlePaymentChange("complimentary")}
                    >
                      Complimentary
                    </p>
                  </div>
                </div>
                {/* {paymentMode === "pre" && (
                  <div>
                    <input
                      type="text"
                      placeholder="Enter upi"
                      className="border border-gray-400 p-1 px-4 rounded-md"
                    />
                  </div>
                )} 
              </div> */}
              <div>
                <div className="flex flex-col md:flex-row items-center my-2 w-full">
                  <div className="flex gap-5 w-full mt-4">
                    {[
                      ...(paymentMethods.online
                        ? [{ label: "Online (Razorpay)", value: "online" }]
                        : []),
                      { label: "Post Paid", value: "post" },
                      { label: "Prepaid", value: "pre" },
                      { label: "Pay on facility", value: "facility" },
                      { label: "Complimentary", value: "complimentary" },
                    ].map(({ label, value }) => {
                      const key = paymentMethodMap[value];
                      const isEnabled = paymentMethods[key];
                      const isSelected = paymentMode === value;

                      return (
                        <div key={value} className="relative group">
                          <p
                            className={`border-2 p-1 px-6 border-black font-medium rounded-full transition-all duration-200 ${isSelected ? "bg-black text-white" : ""
                              } ${!isEnabled
                                ? "opacity-50 cursor-not-allowed"
                                : "cursor-pointer"
                              }`}
                            onClick={() => handlePaymentChange(value)}
                          >
                            {label}
                          </p>
                          {!isEnabled && (
                            <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                              Not available for this facility
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                {facility?.online_payment_enabled && (
                  <p className="text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded-md p-2">
                    Online payment is enabled for this facility. Choosing{" "}
                    <span className="font-semibold">Online (Razorpay)</span> or{" "}
                    <span className="font-semibold">Prepaid</span> will open the
                    Razorpay payment gateway.
                  </p>
                )}
              </div>
            </div>
            <div className="border-b text-xl border-black font-semibold">
              Members
            </div>
            {facility && (facility.min_people || facility.max_people) && (
              <div className="bg-blue-50 p-3 rounded-md mb-4">
                <div className="text-sm font-medium text-blue-800">
                  Facility Capacity:
                  {facility.min_people && ` Min: ${facility.min_people} people`}
                  {facility.min_people && facility.max_people && " | "}
                  {facility.max_people && ` Max: ${facility.max_people} people`}
                </div>
                <div className="text-sm text-blue-600">
                  Current Total:{" "}
                  {(formData.member_adult || 0) +
                    // (formData.member_child || 0) +
                    (formData.guest_adult || 0)}
                  {/* (formData.guest_child || 0)}
                     (formData.tenant_adult || 0}+
                     (formData.tenant_child || 0)} */}{" "}
                  people
                </div>
              </div>
            )}
            {/* <div className="flex flex-col my-2">
              <label htmlFor="" className="font-semibold">
                Comment :
              </label>
              <textareaif (formData.sub_facility_id) {
  postData.append(
    "amenity_booking[sub_facility_id]",
    formData.sub_facility_id
  );
}
                name=""
                id=""
                cols="30"
                rows="2"
                className="border p-1 px-1 border-gray-500 rounded-md"
              />
            </div> */}
            <div className=" ">
              <div className="grid grid-cols-3 gap-4 my-2">
                {/* Member Fields */}
                <div className="flex flex-col items-center border-b border-black pb-2 space-y-2">
                  <label htmlFor="" className="font-semibold">
                    Member:
                  </label>
                  <div className="flex items-center space-x-2">
                    <label htmlFor="member_adult" className="text-sm">
                      Adult
                    </label>
                    <input
                      name="member_adult"
                      type="number"
                      className="flex-1 p-2 border border-gray-300 rounded"
                      placeholder="No. of Member Adult"
                      value={formData.member_adult}
                      onChange={(e) =>
                        handleInputChange("member_adult", e.target.value)
                      }
                    />
                  </div>
                  {/* <div className="flex items-center space-x-2">
                    <label htmlFor="member_child" className="text-sm">
                      Child
                    </label>
                    <input
                      name="member_child"
                      id="member_child"
                      type="number"
                      className="flex-1 p-2 border border-gray-300 rounded"
                      placeholder="No. of Member Child"
                      value={formData.member_child}
                      onChange={(e) =>
                        handleInputChange("member_child", e.target.value)
                      }
                    />
                  </div> */}
                  {!isBlockPricing && (
                    <div>
                      {selectedSlotIds.length > 1 ? "Total (per slot)" : "Total"}: {formData.member_adult * prices.member_price_adult}
                    </div>
                  )}
                </div>

                {/* Guest Fields */}
                <div className="flex flex-col items-center border-b border-black pb-2 space-y-2">
                  <label htmlFor="" className="font-semibold">
                    Guest:
                  </label>
                  <div className="flex items-center space-x-2">
                    <label htmlFor="guest_adult" className="text-sm">
                      Adult
                    </label>
                    <input
                      name="guest_adult"
                      type="number"
                      id="guest_adult"
                      className="flex-1 p-2 border border-gray-300 rounded"
                      placeholder="No. of Guest Adult"
                      value={formData.guest_adult}
                      onChange={(e) =>
                        handleInputChange("guest_adult", e.target.value)
                      }
                    />
                  </div>
                  {/* <div className="flex items-center space-x-2">
                    <label htmlFor="guest_child" className="text-sm">
                      Child
                    </label>
                    <input
                      name="guest_child"
                      id="guest_child"
                      type="number"
                      placeholder="No. of Guest Child"
                      className="flex-1 p-2 border border-grey-300 rounded"
                      value={formData.guest_child}
                      onChange={(e) =>
                        handleInputChange("guest_child", e.target.value)
                      }
                    />
                  </div> */}
                  {!isBlockPricing && (
                    <div>
                      {selectedSlotIds.length > 1 ? "Total (per slot)" : "Total"}: {formData.guest_adult * prices.guest_price_adult}
                    </div>
                  )}
                </div>

                {/* Tenant Fields */}
                {/* <div className="flex flex-col items-center border-b border-black pb-2 space-y-2">
                  <label htmlFor="" className="font-semibold">
                    Tenant:
                  </label>
                  <div className="flex items-center space-x-2">
                    <label htmlFor="tenant_adult" className="text-sm">
                      Adult
                    </label>
                    <input
                      name="tenant_adult"
                      id="tenant_adult"
                      type="number"
                      className="border rounded border-grey-300 p-2 flex"
                      placeholder="No. of Tenant Adult"
                      value={formData.tenant_adult}
                      onChange={(e) =>
                        handleInputChange("tenant_adult", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <label htmlFor="tenant_child" className="text-sm">
                      Child
                    </label>
                    <input
                      name="tenant_child"
                      id="tenant_child"
                      type="number"
                      placeholder="No. Of Tenant Child"
                      className="flex p-2 border border-grey-300 rounded"
                      value={formData.tenant_child}
                      onChange={(e) =>
                        handleInputChange("tenant_child", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    Total:{" "}
                    {formData.tenant_adult * prices.tenant_price_adult +
                      formData.tenant_child * prices.tenant_price_child}
                  </div>
                </div> */}
              </div>

              {/* Final Amount */}
              {isBlockPricing && priceQuote && (
                <div className="flex justify-end">
                  <div className="text-sm text-gray-700 bg-gray-50 border rounded-md px-3 py-2 text-right">
                    <p>
                      Duration: {formatMinutes(priceQuote.minutes)} | Base ({formatMinutes(priceQuote.base_minutes)}): {rupees(priceQuote.base_amount)}
                    </p>
                    {priceQuote.extra_blocks > 0 && (
                      <p>
                        Extra time: {priceQuote.extra_blocks} × {rupees(priceQuote.extra_rate)} per {formatMinutes(priceQuote.extra_duration_minutes)} = {rupees(priceQuote.extra_amount)}
                      </p>
                    )}
                    <p>
                      {rupees(priceQuote.subtotal)}
                      {priceQuote.gst_percent ? ` + ${priceQuote.gst_percent}% GST ${rupees(priceQuote.tax)}` : ""} ={" "}
                      <span className="font-semibold">{rupees(priceQuote.total)}</span>
                    </p>
                  </div>
                </div>
              )}
              {!isBlockPricing && selectedSlotIds.length > 1 && (() => {
                const perSlot = perSlotAmount(facility, formData);
                const count = selectedSlotIds.length;
                const subtotal = perSlot * count;
                const gstPct = Number(facility?.gst_no) || 0;
                const tax = Math.round(subtotal * gstPct) / 100;
                const money = (n) => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
                return (
                  <div className="flex justify-end">
                    <p className="text-sm text-gray-700 bg-gray-50 border rounded-md px-3 py-2">
                      {money(perSlot)} × {count} slots = {money(subtotal)}
                      {gstPct ? ` + ${gstPct}% GST ${money(tax)}` : ""} ={" "}
                      <span className="font-semibold">{money(subtotal + tax)}</span>
                    </p>
                  </div>
                );
              })()}
              <div className="flex items-center space-x-2 justify-end">
                <label htmlFor="gst" className="font-bold">
                  Gst (%):
                </label>
                <input
                  type="text"
                  id="tax"
                  name="tax"
                  value={formData.gst} // GST % configured on the facility
                  disabled
                  className="flex p-2 border border-grey-300 rounded"
                />
              </div>
              <div className="flex items-center space-x-2 justify-end">
                <label htmlFor="amount" className="font-bold">
                  Total Amount:{" "}
                </label>
                <input
                  type="text"
                  id="amount"
                  name="amount"
                  value={amountt ? amountt : formData.amount || 0}
                  disabled
                  className="flex p-2 border border-grey-300 rounded"
                />
              </div>
            </div>
            <div className="flex justify-center gap-3">
              <button
                className="p-2 px-4 flex items-center gap-2 bg-red-400 text-white rounded-md font-medium transition-all duration-300"
                onClick={() => navigate("/bookings")}
              >
                <MdClose /> Cancel
              </button>
              <button
                onClick={postBookFacility}
                disabled={isSubmitting}
                className="p-2 px-4 flex items-center gap-2 bg-green-400 text-white rounded-md font-medium transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <FaCheck /> {isSubmitting ? "Submitting..." : "Submit"}
              </button>
            </div>

            <Collapsible
              readOnly
              trigger={
                <CustomTrigger isOpen={isOpen}>
                  Cancellation Policy:
                </CustomTrigger>
              }
              onOpen={() => setIsOpen(true)}
              onClose={() => setIsOpen(false)}
              className="bg-gray-100 my-4 p-2 rounded-md font-bold "
            >
              <div className="grid  bg-gray-100  rounded-md gap-5 p-4">
                <li className="font-medium">{cancellationPolicy}</li>
              </div>
            </Collapsible>
            <Collapsible
              readOnly
              trigger={
                <CustomTrigger isOpen={isTermOpen}>
                  Terms & Conditions:
                </CustomTrigger>
              }
              onOpen={() => setIsTermOpen(true)}
              onClose={() => setIsTermOpen(false)}
              className="bg-gray-100 my-4 p-2 rounded-md font-bold "
            >
              <div className="grid  bg-gray-100 rounded-md gap-5 p-4">
                <li className="font-medium">{facility.terms}</li>
              </div>
            </Collapsible>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FacilityBooking;