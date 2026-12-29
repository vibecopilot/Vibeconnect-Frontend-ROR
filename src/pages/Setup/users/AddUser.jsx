import React, { useEffect, useState } from "react";
import SetupNavbar from "../../../components/navbars/SetupNavbar";
import toast from "react-hot-toast";
import {
  getFloors,
  getUnits,
  getBuildings,
  postSetupUsers,
} from "../../../api";
import { useNavigate } from "react-router-dom";
import { getItemInLocalStorage } from "../../../utils/localStorage";
import { useSelector } from "react-redux";

const getSites = () => Promise.resolve({ data: [] });

const AddUser = () => {
  const navigate = useNavigate();
  const siteId = getItemInLocalStorage("SITEID");
  const themeColor = useSelector((state) => state.theme.color);

  const [sites, setSites] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [units, setUnits] = useState([]);

  const [selectedTower, setSelectedTower] = useState("");
  const [selectedFloorId, setSelectedFloorId] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("");

  const [selectedUnitName, setSelectedUnitName] = useState("");

  const [members, setMembers] = useState([]);
  const [vendorList, setVendorList] = useState([]);

  // NEW — Profile Image Preview
  const [profileImage, setProfileImage] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    mobile: "",
    status: "",
    userType: "",
    occupancy_type: "",
    birth_date: "",
    lives_here: "",
    membershipType: "Primary",
    panCard: "",
    gstin: "",
    alternateAddress: "",
    anniversary: "",
    alternateEmail: "",
    intercomNumber: "",
    landlineNumber: "",
    evConnection: "",
    is_occupied: "",
    tenant_start_date: "",
    tenant_end_date: "",
    tenant_attachment: null
  });



  const RadioField = ({ label, name, value, onChange, options, required = false }) => {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition">
        <label className="block text-sm font-semibold text-gray-700 mb-3">
          {label} {required && <span className="text-red-500">*</span>}
        </label>

        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const selected = String(value) === String(option.value);

            return (
              <label
                key={option.value}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition-all duration-200
                ${selected
                    ? "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm"
                    : "bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-300 hover:bg-indigo-50"
                  }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.value}
                  checked={selected}
                  onChange={onChange}
                  className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  required={required}
                />

                <span className="text-sm font-medium">
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    );
  };



  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [siteRes, buildingRes] = await Promise.all([
          getSites(),
          getBuildings(),
        ]);
        setSites(siteRes.data || []);
        setBuildings(buildingRes.data || []);
      } catch (error) {
        toast.error("Failed to load dropdown data");
      }
    };

    loadDropdowns();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (files) {
      setFormData({ ...formData, [name]: files[0] });
      return;
    }

    if (name === "mobile") {
      const digits = value.replace(/\D/g, "");
      return setFormData({ ...formData, mobile: digits.slice(0, 10) });
    }

    if (name === "email") {
      return setFormData({ ...formData, email: value.trim() });
    }

    setFormData({ ...formData, [name]: value });
  };

  const handleUnitChange = (e) => {
    const unitId = Number(e.target.value);
    setSelectedUnit(unitId);

    const unit = units.find((u) => Number(u.id) === unitId);
    setSelectedUnitName(unit ? unit.name : "");
  };

  const addMember = () => {
    setMembers([
      ...members,
      { member_type: "", member_name: "", contact: "", relation: "" },
    ]);
  };

  const updateMember = (index, field, value) => {
    const updated = [...members];
    updated[index][field] = value;
    setMembers(updated);
  };

  const removeMember = (index) => {
    setMembers(members.filter((_, i) => i !== index));
  };

  const addVendor = () => {
    setVendorList([...vendorList, { service_type: "", name: "", contact: "" }]);
  };

  const updateVendor = (index, field, value) => {
    const updated = [...vendorList];
    updated[index][field] = value;
    setVendorList(updated);
  };

  const removeVendor = (index) => {
    setVendorList(vendorList.filter((_, i) => i !== index));
  };

  const handleAddUser = async () => {
    const required = [
      "firstname",
      "lastname",
      "email",
      "mobile",
      "password",
      "occupancy_type",
    ];

    for (let key of required) {
      if (!formData[key]) {
        const messageKey =
          key === "occupancy_type" ? "Ownership Type" : key.replace("_", " ");
        return toast.error(`Please enter ${messageKey}`);
      }
    }

    if (!selectedTower || !selectedFloorId || !selectedUnit) {
      return toast.error("Please select Tower, Floor & Unit");
    }

    const userType = (formData.userType || "user").toLowerCase();

    const userStatus =
      userType === "user" && formData.status === "pending"
        ? false
        : true;

    const isAdmin = [
      "pms_admin",
      "security_guard",
      "employee",
      "pms_technician",
    ].includes(userType);

    const livesHereValue =
      formData.lives_here === "true" ||
      formData.lives_here === "Yes" ||
      formData.lives_here === true;

    const sendData = new FormData();

    const userFields = {
      firstname: formData.firstname,
      lastname: formData.lastname,
      email: formData.email,
      password: formData.password,
      mobile: formData.mobile,
      user_type: formData.userType || "user",
      active: true,
      user_status: userStatus,
      is_admin_approved: isAdmin ? true : null,
      birth_date: formData.birth_date,
      anniversary: formData.anniversary,
      email_1: formData.alternateEmail,
      landline_number: formData.landlineNumber,
      intercom_number: formData.intercomNumber,
      pan_number: formData.panCard,
      gst_number: formData.gstin,
      ev_connection: formData.evConnection,
      user_address: formData.alternateAddress,
      membership_type: formData.membershipType,
      lives_here: livesHereValue,
      occupancy_type: formData.occupancy_type,
      is_occupied: formData.is_occupied,
      status: formData.status,
    };

    Object.entries(userFields).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        sendData.append(`user[${key}]`, String(value));
      }
    });

    if (formData.profile_picture) {
      sendData.append("user[profile_picture]", formData.profile_picture);
    }

    sendData.append("user[user_sites][][site_id]", String(siteId));
    sendData.append("user[user_sites][][build_id]", String(selectedTower));
    sendData.append("user[user_sites][][floor_id]", String(selectedFloorId));
    sendData.append("user[user_sites][][unit_id]", String(selectedUnit));
    sendData.append("user[user_sites][][ownership]", formData.occupancy_type);
    sendData.append(
      "user[user_sites][][ownership_type]",
      formData.membershipType.toLowerCase()
    );
    sendData.append("user[user_sites][][is_approved]", "true");
    sendData.append(
      "user[user_sites][][lives_here]",
      String(livesHereValue)
    );

    members.forEach((member, index) => {
      sendData.append(
        `user[user_members][${index}][member_type]`,
        member.member_type || ""
      );
      sendData.append(
        `user[user_members][${index}][member_name]`,
        member.member_name || ""
      );
      sendData.append(
        `user[user_members][${index}][contact]`,
        member.contact || ""
      );
      sendData.append(
        `user[user_members][${index}][relation]`,
        member.relation || ""
      );
    });

    vendorList.forEach((vendor, index) => {
      sendData.append(
        `user[user_vendors][${index}][service_type]`,
        vendor.service_type || ""
      );
      sendData.append(
        `user[user_vendors][${index}][name]`,
        vendor.name || ""
      );
      sendData.append(
        `user[user_vendors][${index}][contact]`,
        vendor.contact || ""
      );
    });

    sendData.append("site_ids[]", String(siteId));

    try {
      await postSetupUsers(sendData);
      toast.success("User added successfully!");
      navigate("/setup/users-setup");
    } catch (error) {
      console.log("API ERROR:", error.response?.data);
      toast.error(error.response?.data?.error || "Failed to add user");
    }
  };

  return (
    <section className="w-full p-6 flex bg-gray-50 min-h-screen">
      <SetupNavbar />
      <div className="w-full p-6 ">
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            handleAddUser();
          }}
          className="w-full bg-white shadow-md rounded-2xl border p-6 sm:p-8"
        >
          {/* ✅ ONLY "Add User Details" background changed to your radial-gradient */}
          <div
            className="text-white text-xl font-bold py-4 text-center rounded-t-xl"
            style={{ background: themeColor }}
          >
            Add User Details
          </div>

          <div className="p-6">
            <h3 className="text-xl font-bold text-gray-700 mb-4 pb-2 border-b border-gray-200">
              Primary & Contact Info
            </h3>

            <div className="flex flex-wrap items-start">
              <div className="w-full sm:w-[150px] text-center mb-6 sm:mb-0">
                <div className="w-[120px] h-[120px] bg-indigo-100 rounded-full mx-auto overflow-hidden border-4 border-indigo-400/50 shadow-md">
                  <img
                    src={
                      profileImage ||
                      "https://www.pngitem.com/pimgs/m/137-1370051_avatar-generic-avatar-hd-png-download.png"
                    }
                    alt=""
                    className="w-full h-full object-cover mx-auto block"
                  />
                </div>

                <button
                  type="button"
                  className="text-2xl mt-2 text-indigo-600 hover:text-indigo-800 transition"
                  onClick={() =>
                    document.getElementById("profileUpload").click()
                  }
                >
                  📷
                </button>

                <input
                  type="file"
                  id="profileUpload"
                  name="profile_picture"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleChange(e);
                    if (e.target.files && e.target.files[0]) {
                      setProfileImage(URL.createObjectURL(e.target.files[0]));
                    }
                  }}
                />
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ml-0 sm:ml-8">
                <div>
                  <label className="text-sm font-medium block mb-1">
                    Title
                  </label>
                  <select
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Title</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Ms.">Ms.</option>
                  </select>
                </div>

                {[
                  { label: "First Name *", name: "firstname" },
                  { label: "Last Name *", name: "lastname" },
                  // { label: "Email *", name: "email", type: "email" },
                  // { label: "Password *", name: "password", type: "password" },
                ].map((f) => (
                  <div key={f.name}>
                    <label className="text-sm font-medium block mb-1">
                      {f.label}
                    </label>
                    <input
                      type={f.type || "text"}
                      name={f.name}
                      value={formData[f.name]}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                ))}
                <div>
                  <label className="text-sm font-medium block mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    autoComplete="new-email"
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">
                    Mobile *
                  </label>
                  <div className="flex gap-2">
                    {/* <select
                      className="border border-gray-300 rounded-md py-2 w-20"
                      defaultValue="+91"
                    >
                      <option>+91</option>
                    </select> */}
                    <input
                      name="mobile"
                      value={formData.mobile}
                      onChange={handleChange}
                      required
                      maxLength="10"
                      className="w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium block mb-1">
                    Tower *
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                    value={selectedTower}
                    onChange={async (e) => {
                      const id = e.target.value;
                      setSelectedTower(id);
                      setSelectedFloorId("");
                      setFloors([]);
                      setSelectedUnit("");
                      setUnits([]);
                      setSelectedUnitName("");

                      if (id) {
                        try {
                          const res = await getFloors(id);
                          setFloors(res.data || []);
                        } catch (error) {
                          toast.error("Failed to fetch floors");
                        }
                      }
                    }}
                    required
                  >
                    <option value="">Select Building</option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium block mb-1">
                    Floor *
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                    value={selectedFloorId}
                    onChange={async (e) => {
                      const id = e.target.value;
                      setSelectedFloorId(id);
                      setSelectedUnit("");
                      setUnits([]);
                      setSelectedUnitName("");

                      if (id) {
                        try {
                          const res = await getUnits(id);
                          setUnits(res.data || []);
                        } catch (error) {
                          toast.error("Failed to fetch units");
                        }
                      }
                    }}
                    required
                    disabled={!selectedTower}
                  >
                    <option value="">Select Floor</option>
                    {floors.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium block mb-1">
                    Unit  *
                  </label>

                  <select
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                    value={selectedUnit || ""}
                    onChange={handleUnitChange}
                    required
                    disabled={!selectedFloorId || units.length === 0}
                  >
                    <option value="">Select Unit</option>

                    {Array.isArray(units) && units.length > 0 ? (
                      units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))
                    ) : (
                      <option disabled>No Units Available</option>
                    )}
                  </select>
                </div>

              </div>
            </div>



            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">

              <RadioField
                label="Ownership Type"
                name="occupancy_type"
                value={formData.occupancy_type}
                onChange={handleChange}
                required
                options={[
                  { label: "Owner", value: "owner" },
                  { label: "Tenant", value: "tenant" },
                  { label: "Employee", value: "employee" },
                ]}
              />

              <RadioField
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
                options={[
                  { label: "Pending", value: "pending" },
                  { label: "Approved", value: "complete" },
                  { label: "Rejected", value: "rejected" },
                ]}
              />

              <RadioField
                label="Occupied"
                name="is_occupied"
                value={formData.is_occupied}
                onChange={handleChange}
                options={[
                  { label: "Yes", value: "true" },
                  { label: "No", value: "false" },
                ]}
              />

              <RadioField
                label="Membership Type"
                name="membershipType"
                value={formData.membershipType}
                onChange={handleChange}
                required
                options={[
                  { label: "Primary", value: "Primary" },
                  { label: "Secondary", value: "Secondary" },
                ]}
              />

              <RadioField
                label="User Type"
                name="userType"
                value={formData.userType}
                onChange={handleChange}
                required
                options={[
                  { label: "Admin", value: "pms_admin" },
                  { label: "Technician", value: "pms_technician" },
                  { label: "Security Guard", value: "security_guard" },
                  { label: "Valet Manager", value: "valet_manager" },
                  { label: "User", value: "user" },
                ]}
              />

              <RadioField
                label="Lives Here "
                name="lives_here"
                value={formData.lives_here}
                onChange={handleChange}
                required
                options={[
                  { label: "Yes", value: "true" },
                  { label: "No", value: "false" },
                ]}
              />

            </div>

            {/* </div> */}
            {/* ))} */}
          </div>
          {/* </div> */}
          <div className="mt-4">
            <label className="text-sm font-medium block mb-1">
              Alternate Address <span className="text-gray-500">(Optional)</span>
            </label>
            <textarea
              name="alternateAddress"
              value={formData.alternateAddress}
              onChange={handleChange}
              className="border border-gray-300 rounded-md w-full h-20 p-3"
            ></textarea>
          </div>
          {/* </div> */}


          <div className="border-t border-gray-300 p-6">
            <h3 className="text-xl font-bold text-gray-700 mb-4 pb-2 border-b border-gray-200">
              Additional Info & Utilities
              <span className="text-gray-400 text-sm ml-2">(Optional)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: "Birth Date", name: "birth_date", type: "date" },
                { label: "Anniversary", name: "anniversary", type: "date" },
                {
                  label: "Alternate Email",
                  name: "alternateEmail",
                  type: "email",
                },
                { label: "Intercom Number", name: "intercomNumber" },
                { label: "Landline Number", name: "landlineNumber" },
                {
                  label: "EV Connection",
                  name: "evConnection",
                  type: "select",
                  options: [
                    { value: "", label: "Select EV Connection" },
                    { value: "yes", label: "Yes" },
                    { value: "no", label: "No" },
                  ],
                },
              ].map((f) => (
                <div key={f.name}>
                  <label className="text-sm font-medium block mb-1">
                    {f.label}
                  </label>

                  {f.type === "select" ? (
                    <select
                      name={f.name}
                      value={formData[f.name]}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-md px-3 py-2"
                    >
                      {f.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type || "text"}
                      name={f.name}
                      value={formData[f.name]}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end px-6 py-4  rounded-b-xl border-t border-gray-200 gap-3">
            <button
              className="bg-gray-800 text-white px-8 py-3 rounded-lg font-semibold shadow-lg hover:bg-gray-900"
              onClick={() => navigate("/setup/users-setup")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-semibold shadow-lg hover:bg-indigo-700"
            >
              Create User
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddUser;
