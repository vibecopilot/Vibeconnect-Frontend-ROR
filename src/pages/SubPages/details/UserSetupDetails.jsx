import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import SetupNavbar from "../../../components/navbars/SetupNavbar";
import {
  getSetupUsers,
  addUserToAnotherFlat,
  putSetupUser,
  updateUserAdminApproval,
  getBuildingsList,
  getFloorsByBuilding,
  getUnitsByFloor,
  getSetupUsersById,
} from "../../../api";
import { getItemInLocalStorage } from "../../../utils/localStorage";
import { useSelector } from "react-redux";

const UserSetupDetails = () => {
  const { siteId, id } = useParams();
  const [user, setUser] = useState(null);
  const [showAddFlatModal, setShowAddFlatModal] = useState(false);
  const navigate = useNavigate();
  const token = getItemInLocalStorage("TOKEN");
  const themeColor = useSelector((state) => state.theme.color);
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [units, setUnits] = useState([]);

  const [loadingBuildings, setLoadingBuildings] = useState(false);
  const [loadingFloors, setLoadingFloors] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(false);

  const getAssociationNames = (site) => {
    const building = buildings?.find(
      (item) => Number(item.id) === Number(site.build_id)
    );

    const floor = floors?.find(
      (item) => Number(item.id) === Number(site.floor_id)
    );

    const unit = units?.find(
      (item) => Number(item.id) === Number(site.unit_id)
    );

    return {
      buildingName: building?.name || "N/A",
      floorName: floor?.name || "N/A",
      unitName: unit?.name || "N/A",
    };
  };

  const handleAdminApproval = async (status) => {
    try {
      const payload = {
        user_status: true,
        is_admin_approved: status,
      };

      await updateUserAdminApproval(id, payload, token);

      toast.success(status ? "User Approved Successfully" : "User Rejected");

      fetchUserDetails(); // refresh user data
    } catch (error) {
      console.error(error);
      toast.error("Failed to update approval");
    }
  };

  const [profilePreview, setProfilePreview] = useState(null);

  const handleProfileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) setProfilePreview(URL.createObjectURL(file));
  };


  const fetchUserDetails = useCallback(async () => {
    try {
      const res = await getSetupUsersById(id);

      if (!res?.data) {
        toast.error("Failed to fetch user details");
        return;
      }
      const responseData = res.data;

      const foundUser = responseData.user || responseData;

      if (String(foundUser.id) === String(id)) {
        setUser(foundUser);
      } else {
        console.error("User ID mismatch:", foundUser);
        toast.error("User not found");
        navigate("/setup/users-setup");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Something went wrong while fetching user details"
      );
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchUserDetails();
  }, [fetchUserDetails]);

  // Load Buildings
  const fetchBuildings = async () => {
    try {
      setLoadingBuildings(true);

      const res = await getBuildingsList();

      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.buildings || [];

      setBuildings(data);
    } catch (error) {
      console.error("Building API Error:", error);
      toast.error("Failed to load buildings");
    } finally {
      setLoadingBuildings(false);
    }
  };

  // Load Floors based on Building
  const fetchFloors = async (buildingId) => {
    try {
      setLoadingFloors(true);
      setFloors([]);
      setUnits([]);

      const res = await getFloorsByBuilding(buildingId);

      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.floors || [];

      setFloors(data);
    } catch (error) {
      console.error("Floor API Error:", error);
      toast.error("Failed to load floors");
    } finally {
      setLoadingFloors(false);
    }
  };

  // Load Units based on Floor
  const fetchUnits = async (floorId) => {
    try {
      setLoadingUnits(true);
      setUnits([]);

      const res = await getUnitsByFloor(floorId);

      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.units || [];

      setUnits(data);
    } catch (error) {
      console.error("Unit API Error:", error);
      toast.error("Failed to load units");
    } finally {
      setLoadingUnits(false);
    }
  };

  // Building selection
  const handleBuildingChange = (e) => {
    const buildingId = e.target.value;

    setAddFlatForm((prev) => ({
      ...prev,
      building: buildingId,
      floor: "",
      flatNumber: "",
    }));

    setFloors([]);
    setUnits([]);

    if (buildingId) {
      fetchFloors(buildingId);
    }
  };

  // Floor selection
  const handleFloorChange = (e) => {
    const floorId = e.target.value;

    setAddFlatForm((prev) => ({
      ...prev,
      floor: floorId,
      flatNumber: "",
    }));

    setUnits([]);

    if (floorId) {
      fetchUnits(floorId);
    }
  };

  // Unit selection
  const handleUnitChange = (e) => {
    setAddFlatForm((prev) => ({
      ...prev,
      flatNumber: e.target.value,
    }));
  };

  const updateStatus = async (status) => {
    try {
      const updatedUser = { ...(user || {}), user_status: status };
      setUser(updatedUser);
      await putSetupUser(id, updatedUser);
      toast.success(status ? "User Activated" : "User Deactivated");
    } catch (err) {
      toast.error("Failed to update status");
      console.log(err);
    }
  };


  const [addFlatForm, setAddFlatForm] = useState({
    site: siteId || "",
    building: "",
    floor: "",
    flatNumber: "",
    ownershiptype: "",
    membershiptype: "Primary",
    livesHere: "Yes",
    is_admin_approved: "",
  });


  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setAddFlatForm((prev) => ({ ...prev, [name]: value }));
  };

  const openAddFlatModal = () => {
    const existingSite =
      user?.user_sites?.find(
        (site) => String(site.site_id) === String(siteId)
      ) || user?.user_sites?.[0] || {};

    setAddFlatForm((prev) => ({
      ...prev,
      building: "",
      floor: "",
      flatNumber: "",
      ownershiptype: String(existingSite.ownership || "").toLowerCase(),
      membershiptype: String(
        existingSite.ownership_type || "primary"
      ).toLowerCase(),
      is_admin_approved:
        user?.is_admin_approved === true
          ? "true"
          : user?.is_admin_approved === false
            ? "false"
            : "",
      landlineNumber: user?.landline_number || "",
      intercomNumber: user?.intercom_number || "",
      gstNumber: user?.gst_number || "",
      panNumber: user?.pan_number || "",
    }));

    setFloors([]);
    setUnits([]);
    setShowAddFlatModal(true);

    fetchBuildings();
  };

  const closeAddFlatModal = () => setShowAddFlatModal(false);



  const handleAddFlatSubmit = async (e) => {
    e.preventDefault();

    if (!addFlatForm.building) {
      return toast.error("Please select Building");
    }

    if (!addFlatForm.floor) {
      return toast.error("Please select Floor");
    }

    if (!addFlatForm.flatNumber) {
      return toast.error("Please select Unit");
    }

    if (!addFlatForm.ownershiptype) {
      return toast.error("Please select Ownership Type");
    }

    if (!addFlatForm.membershiptype) {
      return toast.error("Please select Membership Type");
    }

    try {
      const formData = new FormData();

      // Resolve site ID
      const currentSiteId =
        siteId ||
        user?.site_id ||
        user?.user_sites?.[0]?.site_id ||
        user?.user_sites?.[0]?.site?.id;

      if (!currentSiteId) {
        console.error("Site ID missing:", {
          siteId,
          userSiteId: user?.site_id,
          userSites: user?.user_sites,
        });

        return toast.error("Site ID is missing");
      }

      // Existing unit associations
      const existingSites = user?.user_sites || [];

      existingSites.forEach((site) => {
        const existingSiteId =
          site.site_id ||
          site.site?.id ||
          currentSiteId;

        const existingBuildingId =
          site.build_id ||
          site.building_id ||
          site.building?.id;

        const existingFloorId =
          site.floor_id ||
          site.floor?.id;

        const existingUnitId =
          site.unit_id ||
          site.unit?.id;

        // Do not submit incomplete associations
        if (
          !existingSiteId ||
          !existingBuildingId ||
          !existingFloorId ||
          !existingUnitId
        ) {
          console.warn("Skipping incomplete existing association:", site);
          return;
        }

        formData.append(
          "user[user_sites][][site_id]",
          String(existingSiteId)
        );

        formData.append(
          "user[user_sites][][build_id]",
          String(existingBuildingId)
        );

        formData.append(
          "user[user_sites][][floor_id]",
          String(existingFloorId)
        );

        formData.append(
          "user[user_sites][][unit_id]",
          String(existingUnitId)
        );

        formData.append(
          "user[user_sites][][ownership]",
          String(site.ownership || "owner").toLowerCase()
        );

        formData.append(
          "user[user_sites][][ownership_type]",
          String(site.ownership_type || "primary").toLowerCase()
        );

        formData.append(
          "user[user_sites][][lives_here]",
          String(site.lives_here ?? true)
        );
      });

      // Newly selected unit
      formData.append(
        "user[user_sites][][site_id]",
        String(currentSiteId)
      );

      formData.append(
        "user[user_sites][][build_id]",
        String(addFlatForm.building)
      );

      formData.append(
        "user[user_sites][][floor_id]",
        String(addFlatForm.floor)
      );

      formData.append(
        "user[user_sites][][unit_id]",
        String(addFlatForm.flatNumber)
      );

      formData.append(
        "user[user_sites][][ownership]",
        addFlatForm.ownershiptype.toLowerCase()
      );

      formData.append(
        "user[user_sites][][ownership_type]",
        addFlatForm.membershiptype.toLowerCase()
      );

      formData.append(
        "user[user_sites][][lives_here]",
        String(addFlatForm.livesHere === "Yes")
      );

      formData.append(
        "user[is_admin_approved]",
        addFlatForm.is_admin_approved === ""
          ? ""
          : String(addFlatForm.is_admin_approved)
      );

      // Debug FormData before API call
      console.log("USER UPDATE PAYLOAD:");

      for (const [key, value] of formData.entries()) {
        console.log(key, value);
      }

      // Use existing USER PUT API
      const response = await putSetupUser(id, formData);

      console.log("User Update Response:", response);

      toast.success("Another unit added successfully");

      setShowAddFlatModal(false);

      await fetchUserDetails();

    } catch (error) {
      console.error("PUT USER API ERROR:", error);
      console.error("API ERROR RESPONSE:", error.response?.data);

      toast.error(
        error.response?.data?.message ||
        "Failed to add another unit"
      );
    }
  };



  if (!user) {
    return (
      <div className="min-h-screen flex">
        <aside className="hidden md:flex w-64 bg-white border-r p-4">
          <SetupNavbar />
        </aside>

        <main className="flex-1 flex items-center justify-center">
          <p className="text-lg text-white font-semibold">
            Loading user details...
          </p>
        </main>
      </div>
    );
  }

  return (
    <>
      <section className="flex flex-col md:flex-row min-h-screen">
        <SetupNavbar />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 overflow-auto">
          <div className="w-full bg-white/95 backdrop-blur shadow-xl rounded-2xl border border-white/40 p-6 sm:p-8">
            <div
              className="text-white text-xl font-bold py-4 text-center rounded-t-xl -mx-6 -mt-6 mb-6 sm:-mx-8 sm:-mt-8"
              style={{ background: themeColor }}
            >
              User Details
            </div>

            <div className="flex items-center justify-between mb-8">
              <button
                type="button"
                onClick={() => navigate("/setup/users-setup")}
                className="px-3 py-2 text-sm border border-gray-300 text-black bg-white rounded-lg hover:bg-gray-100 transition"
              >
                Back
              </button>

              <button
                type="button"
                style={{ background: themeColor }}
                onClick={openAddFlatModal}
                className="px-3 py-2 text-sm text-white rounded-lg hover:bg-blue-700 transition"
              >
                Add To Another Unit
              </button>
            </div>

            <div className="flex justify-center mb-10">
              <div className="flex flex-col items-center">
                <div className="w-[140px] h-[140px] rounded-full bg-indigo-100 border-4 border-indigo-400/50 shadow-md overflow-hidden">
                  <img
                    src={
                      profilePreview ||
                      user.profile_pic ||
                      "https://www.pngitem.com/pimgs/m/137-1370051_avatar-generic-avatar-hd-png-download.png"
                    }
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("profileUpload")?.click()
                  }
                  className="text-3xl mt-3 text-indigo-600 hover:text-indigo-800 transition"
                >
                  📷
                </button>

                <input
                  type="file"
                  id="profileUpload"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProfileUpload}
                />
              </div>
            </div>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">
                Basic Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <InfoBox label="First Name" value={user.firstname} />
                <InfoBox label="Last Name" value={user.lastname} />
                <InfoBox label="Email" value={user.email} />
                <InfoBox label="Mobile" value={user.mobile} />
                <InfoBox label="lives_here" value={user.lives_here ? "Yes" : "No"} />

                <div className="bg-[#F9FAFB] p-4 rounded-lg shadow-sm">
                  <strong>Status:</strong>
                  <div className="mt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => updateStatus(true)}
                      className={`px-2 py-1.5 text-sm rounded-lg border font-medium
                        ${user.user_status
                          ? "bg-green-600 text-white border-green-700"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                    >
                      Active
                    </button>

                    <button
                      type="button"
                      onClick={() => updateStatus(false)}
                      className={`px-2 py-1.5 text-sm rounded-lg border font-medium
                        ${!user.user_status
                          ? "bg-red-600 text-white border-red-700"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                    >
                      Inactive
                    </button>
                  </div>
                </div>
                <InfoBox label="Occupied" value={user.is_occupied ? "Yes" : "No"} />

                <div className="bg-[#F9FAFB] p-4 rounded-lg shadow-sm">
                  <strong>Approvals:</strong>

                  {/* Show Approve / Reject buttons only if admin approval is pending */}
                  {user.is_admin_approved === null ? (
                    <div className="mt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleAdminApproval(true)}
                        className="px-3 py-1.5 text-sm rounded-lg border font-medium bg-green-600 text-white border-green-700 hover:bg-green-700"
                      >
                        Approve
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAdminApproval(false)}
                        className="px-3 py-1.5 text-sm rounded-lg border font-medium bg-red-600 text-white border-red-700 hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <p
                      className={`mt-2 font-medium ${user.is_admin_approved
                        ? "text-green-600"
                        : "text-red-600"
                        }`}
                    >
                      {user.is_admin_approved ? "Approved" : "Rejected"}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">
                Other Details / Unit Information
              </h2>

              {user.user_sites && user.user_sites.length > 0 ? (
                <div className="space-y-4">
                  {user.user_sites.map((site, index) => {
                    const hierarchyParts = site.hierarchy
                      ? site.hierarchy.split("/").pop().split(" - ").map((item) => item.trim())
                      : [];

                    const buildingName = hierarchyParts[0] || "N/A";
                    const floorName = hierarchyParts[1] || "N/A";
                    const unitName = hierarchyParts.slice(2).join(" - ") || "N/A";

                    return (
                      <div
                        key={site.id || index}
                        className="border border-gray-200 rounded-xl p-5 bg-gray-50"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-semibold text-gray-800">
                            Unit Association {index + 1}
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <InfoBox
                            label="Building Name"
                            value={buildingName}
                          />

                          <InfoBox
                            label="Floor Name"
                            value={floorName}
                          />

                          <InfoBox
                            label="Unit Name"
                            value={unitName}
                          />

                          <InfoBox
                            label="Ownership Type"
                            value={site.ownership}
                          />

                          <InfoBox
                            label="Membership Type"
                            value={site.ownership_type}
                          />

                          <InfoBox
                            label="Hierarchy"
                            value={site.hierarchy}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-gray-500">No unit associations found.</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 text-sm">
                <InfoBox label="Phase" value={user.user_phase} />
                <InfoBox label="GST Number" value={user.gst_number} />
                <InfoBox label="PAN Number" value={user.pan_number} />
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">
                App
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                <InfoBox
                  label="App Downloaded"
                  value={user.is_downloaded ? "Yes" : "No"}
                />

                <InfoBox
                  label="App Download Device Name"
                  value={
                    user.user_deives?.length
                      ? user.user_deives[user.user_deives.length - 1]?.device_name || "N/A"
                      : "N/A"
                  }
                />

                <InfoBox
                  label="App Download Device Type"
                  value={
                    user.user_deives?.length
                      ? user.user_deives[user.user_deives.length - 1]?.device_type || "N/A"
                      : "N/A"
                  }
                />

                <InfoBox label="User Type" value={user.user_type} />
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">
                Contact Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <InfoBox label="Alternate Email" value={user.email_1} />
                <InfoBox label="Landline" value={user.landline_number} />
                <InfoBox label="Intercom" value={user.intercom_number} />
                <InfoBox label="Alternate Address" value={user.user_address} />
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">
                Record Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <InfoBox
                  label="Created On"
                  value={
                    user.created_at
                      ? new Date(user.created_at).toLocaleString()
                      : "N/A"
                  }
                />
                <InfoBox
                  label="Updated On"
                  value={
                    user.updated_at
                      ? new Date(user.updated_at).toLocaleString()
                      : "N/A"
                  }
                />
              </div>
            </section>
          </div>
        </main>
      </section>

      {showAddFlatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black opacity-40"
            onClick={closeAddFlatModal}
          />

          <div className="relative z-10 w-full max-w-3xl mx-4 bg-white rounded-2xl shadow-xl overflow-auto">
            <div
              className="text-white text-lg font-bold py-3 text-center rounded-t-2xl"
              style={{ background: themeColor }}
            >
              Add to Another Unit
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-b">
              <p className="text-sm text-gray-600">
                Fill the details to add this user to another unit.
              </p>
              <button
                onClick={closeAddFlatModal}
                className="text-gray-500 hover:text-gray-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddFlatSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* Building */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Building *
                  </label>

                  <select
                    name="building"
                    value={addFlatForm.building}
                    onChange={handleBuildingChange}
                    disabled={loadingBuildings}
                    required
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm disabled:bg-gray-100"
                  >
                    <option value="">
                      {loadingBuildings ? "Loading Buildings..." : "Select Building"}
                    </option>

                    {buildings.map((building) => (
                      <option key={building.id} value={building.id}>
                        {building.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Floor */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Floor *
                  </label>

                  <select
                    name="floor"
                    value={addFlatForm.floor}
                    onChange={handleFloorChange}
                    disabled={!addFlatForm.building || loadingFloors}
                    required
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm disabled:bg-gray-100"
                  >
                    <option value="">
                      {loadingFloors ? "Loading Floors..." : "Select Floor"}
                    </option>

                    {floors.map((floor) => (
                      <option key={floor.id} value={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Unit */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit *
                  </label>

                  <select
                    name="flatNumber"
                    value={addFlatForm.flatNumber}
                    onChange={handleUnitChange}
                    disabled={!addFlatForm.floor || loadingUnits}
                    required
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm disabled:bg-gray-100"
                  >
                    <option value="">
                      {loadingUnits ? "Loading Units..." : "Select Unit"}
                    </option>

                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name}
                      </option>
                    ))}
                  </select>
                </div>



                {renderInputOrSelect(
                  "Ownership Type",
                  "ownershiptype",
                  "select",
                  addFlatForm,
                  handleFormChange,
                  [
                    { value: "", label: "Select" },
                    { value: "owner", label: "Owner" },
                    { value: "tenant", label: "Tenant" },
                    { value: "employee", label: "Employee" }
                  ]
                )}

                {renderInputOrSelect(
                  "Membership Type",
                  "membershiptype",
                  "select",
                  addFlatForm,
                  handleFormChange,
                  [
                    { value: "primary", label: "Primary" },
                    { value: "secondary", label: "Secondary" },
                  ]
                )}

                {renderInputOrSelect(
                  "Status",
                  "is_admin_approved",
                  "select",
                  addFlatForm,
                  handleFormChange,
                  [
                    { value: "", label: "Pending" },
                    { value: "true", label: "Approved" },
                    { value: "false", label: "Rejected" },
                  ]
                )}

              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={closeAddFlatModal}
                  className="px-4 py-2 text-sm rounded-lg border border-gray-300 bg-white hover:bg-gray-100"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={{ background: themeColor }}
                  className="px-4 py-2 text-sm rounded-lg text-white hover:bg-green-700"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

const InfoBox = ({ label, value, color = "text-gray-700" }) => (
  <div className="bg-gray-50 p-4 rounded-lg shadow-sm hover:shadow transition">
    <strong>{label}:</strong>
    <p className={`mt-1 ${color}`}>{value ?? "N/A"}</p>
  </div>
);

const renderInputOrSelect = (
  label,
  name,
  type,
  form,
  onChange,
  options = [],
  disabled = false,
) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>

      {type === "select" ? (
        <select
          name={name}
          value={form[name] ?? ""}
          onChange={onChange}
          disabled={disabled}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm disabled:bg-gray-100"
        >
          {options.map((opt, idx) => (
            <option key={idx} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="text"
          name={name}
          value={form[name] ?? ""}
          onChange={onChange}
          placeholder={label}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
        />
      )}
    </div>
  );
};

export default UserSetupDetails;
