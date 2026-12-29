import Collapsible from "react-collapsible";
import React, { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import { useNavigate } from "react-router-dom";
import FileInput from "../../Buttons/FileInput";
import {
  getItemInLocalStorage,
  setItemInLocalStorage,
} from "../../utils/localStorage";
import {
  fetchSubCategories,
  getAssignedTo,
  getComplaints,
  getFloors,
  getUnits,
  postComplaintsDetails,
  getComplaintMode,
  getSetupUsers,
  getIssueType,
  getHelpDeskCategoriesSetup,
} from "../../api";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import Select from "react-select";
import FileInputBox from "../../containers/Inputs/FileInputBox";
import { FaCheck } from "react-icons/fa";
import { MdClose } from "react-icons/md";
const CreateTicket = () => {
  const navigate = useNavigate();

  const [behalf, setBehalf] = useState("self");
  const [ticketType, setTicketType] = useState("");
  //   const [selectedOption, setSelectedOption] = useState("");
  const [loading, setLoading] = useState(false);
  const [issueTypes, setIssueTypes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [selectedCustomerPriority, setSelectedCustomerPriority] = useState("");
  const [units, setUnits] = useState([]);
  const [ticketCategories, setTicketCategories] = useState([]);
  const [user, setUser] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState("");
  const [assignedUser, setAssignedUser] = useState([]);
  const [assined, setAssigned] = useState([]);
  const [reqName, setReqName] = useState("");
  const [floor, setFloor] = useState([]);
  const [complaintMode, setComplaintMode] = useState([]);
  const [unitName, setUnitName] = useState([]);
  const [ticketFor, setTicketFor] = useState("Self");
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    category_type_id: "",
    sub_category_id: "",
    priority: "",
    of_phase: "pms",
    // site_id: selectedSiteId,
    heading: "",
    documents: [],
    building_name: "",
    unit_id: "",
    floor_name: "",
    assigned_to: "",
    issue_type_id: "",
    issue_related_to: "",
    complaint_type: "",
    complaint_mode_id: "",
  });

  console.log(formData);
  // console.log(attachments);

  const userName = localStorage.getItem("Name");

  const siteID = getItemInLocalStorage("SITEID");
  const IssueTypeLabelSiteIds = ["74", "78", "77", "85", "86", "87", "88", "89", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "100", "101", "102", "103"];
  const showExtendedIssueTypes = IssueTypeLabelSiteIds.includes(String(siteID));
  const building = getItemInLocalStorage("Building");

  useEffect(() => {
    const fetchIssueTypes = async () => {
      try {
        const response = await getIssueType();
        const types = Array.isArray(response.data) ? response.data : [];
        setIssueTypes(types);

        // If no issue types are configured, fetch all helpdesk categories
        // directly so Category/Sub-Category are still usable.
        if (types.length === 0) {
          try {
            const catResponse = await getHelpDeskCategoriesSetup(undefined, siteID);
            const categoryData = catResponse.data;
            setTicketCategories(
              Array.isArray(categoryData)
                ? categoryData
                : categoryData?.helpdesk_categories || categoryData?.categories || []
            );
          } catch (catError) {
            console.error("Error fetching helpdesk categories:", catError);
          }
        }
      } catch (error) {
        console.log(error);
      }
    };

    const fetchData = async () => {
      const response = await fetchSubCategories(14);
      // console.log("subCategories:", response);
      const responce = await getComplaints();
      // console.log("complaints", responce)
    };

    const fetchAssignedTo = async () => {
      try {
        const response = await getAssignedTo();
        setAssignedUser(response.data);
        // setEditTicketInfo(response.data);
      } catch (error) {
        console.error("Error fetching assigned users:", error);
      }
    };

    const fetchFloor = async () => {
      try {
        const fetchFloor = await getFloors();
        // console.log("Floors", fetchFloor)
      } catch (error) {
        error;
      }
    };

    const fetchComplaintMode = async () => {
      try {
        const response = await getComplaintMode();
        const complaint = response.data;
        setComplaintMode(complaint);
      } catch (error) {
        error;
      }
    };

    const fetchUsers = async () => {
      try {
        const setupUsers = await getSetupUsers(); // API call to fetch users
        const formattedOptions = setupUsers.data.map((user) => ({
          value: user.id,
          label: user.firstname,
        }));

        setUsers(formattedOptions);
        console.log(formattedOptions);
      } catch (error) {
        console.log(error);
      }
    };

    fetchIssueTypes();
    fetchData();
    fetchAssignedTo();
    fetchFloor();
    fetchComplaintMode();
    fetchUsers();
    // fetchUnits();
  }, []);

  const handleOptionChange = (event, setState) => {
    setState(event.target.value);
  };

  // const handleFileChange = async (event) => {
  //   const files = event.target.files;
  //   const base64Array = [];

  //   for (const file of files) {
  //     const base64 = await convertFileToBase64(file);
  //     base64Array.push(base64);
  //   }
  //   // console.log("Array base64-", base64Array);
  //   const formattedBase64Array = base64Array.map((base64) => {
  //     return base64.split(",")[1];
  //   });

  //   console.log("Format", formattedBase64Array);

  //   setFormData({
  //     ...formData,
  //     documents: formattedBase64Array,
  //   });
  // };

  // const convertFileToBase64 = (file) => {
  //   return new Promise((resolve, reject) => {
  //     const reader = new FileReader();
  //     reader.readAsDataURL(file);
  //     reader.onload = () => resolve(reader.result);
  //     reader.onerror = (error) => reject(error);
  //   });
  // };

  // file append test
  // const handleFileChange = (event, fieldName) => {
  //   const files = Array.from(event.target.files);
  //   setFormData({
  //     ...formData,
  //     [fieldName]: files,
  //   });
  // };

  const handleUserChange = (selectedOption) => {
    setSelectedUser(selectedOption); // Update selected user state
    console.log("Selected user:", selectedOption);
  };

  const handleChange = async (e) => {
    async function fetchSubCategory(categoryId) {
      try {
        const cat = await fetchSubCategories(categoryId);
        setUnits(
          cat.data.sub_categories.map((item) => ({
            name: item.name,
            id: item.id,
          }))
        );
        // console.log(cat);
      } catch (e) {
        console.log(e);
      }
    }

    if (e.target.type === "select-one" && e.target.name === "category_type_id") {
      const categoryId = Number(e.target.value);
      await fetchSubCategory(categoryId);
      setFormData((previousFormData) => ({
        ...previousFormData,
        category_type_id: categoryId,
        sub_category_id: "",
        documents: [],
      }));
    } else {
      setFormData((previousFormData) => ({
        ...previousFormData,
        [e.target.name]: e.target.value,
      }));
    }
  };

  const handleRelatedToChange = async (e) => {
    const issueTypeId = e.target.value;
    const issueTypeName = e.target.options[e.target.selectedIndex]?.text || "";

    setFormData((previousFormData) => ({
      ...previousFormData,
      issue_type_id: issueTypeId,
      issue_related_to: issueTypeName,
      category_type_id: "",
      sub_category_id: "",
    }));
    setTicketCategories([]);
    setUnits([]);

    if (!issueTypeId) return;

    try {
      const response = await getHelpDeskCategoriesSetup(issueTypeId, siteID);
      const categoryData = response.data;
      setTicketCategories(
        Array.isArray(categoryData)
          ? categoryData
          : categoryData?.helpdesk_categories || categoryData?.categories || []
      );
    } catch (error) {
      console.error("Error fetching ticket categories:", error);
      toast.error("Failed to load categories");
    }
  };

  const handleAssChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const buildingChange = async (e) => {
    async function fetchFloor(floorID) {
      try {
        const build = await getFloors(floorID);
        // console.log("units n", build.data);
        setFloor(build.data.map((item) => ({ name: item.name, id: item.id })));
      } catch (e) {
        console.log(e);
      }
    }

    async function getUnit(UnitID) {
      try {
        const unit = await getUnits(UnitID);
        setUnitName(
          unit.data.map((item) => ({ name: item.name, id: item.id }))
        );
      } catch (error) {
        console.log(error);
      }
    }

    if (e.target.type === "select-one" && e.target.name === "building_name") {
      const BuildID = Number(e.target.value);
      await fetchFloor(BuildID);

      setFormData({
        ...formData,
        building_name: BuildID,
      });
    } else if (
      e.target.type === "select-one" &&
      e.target.name === "floor_name"
    ) {
      const UnitID = Number(e.target.value);
      await getUnit(UnitID);
      setFormData({
        ...formData,
        floor_name: UnitID,
      });
    } else {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value,
      });
    }
  };

  // const handleSubmit = async (e) => {
  //   e.preventDefault();

  //   if (!formData.building_name || !formData.floor_name) {
  //     return toast.error("Please Select Tower Name & Floor!");
  //   }
  //   if (!formData.category_type_id) {
  //     return toast.error("Please select category");
  //   }
  //   if (!formData.heading) {
  //     return toast.error("Please provide title");
  //   }

  //   try {
  //     toast.loading("Please wait generating ticket!");

  //     const response = await postComplaintsDetails(formData);
  //     // const response = await postComplaintsDetails(formData);
  //     console.log("Complaint submitted successfully:", response);
  //     setFormData({
  //       category_type_id: "",
  //       sub_category_id: "",
  //       text: "",
  //       heading: "",
  //       of_phase: "pms",
  //       site_id: selectedSiteId,
  //       assigned_to: "",
  //       priority: "",
  //       documents: [],
  //       building_name: "",
  //       unit_id: "",
  //       floor_name: "",
  //       issue_type_id: "",
  //       complaint_type: "",
  //       complaint_mode: "",
  //     });
  //     toast.dismiss();
  //     toast.success("Ticket generated by Admin");
  //     navigate("/tickets");
  //   } catch (error) {
  //     console.error("Error submitting complaint:", error);
  //     toast.dismiss();
  //   }
  // };

  const handleFileChange = (files, fieldName) => {
    setFormData((prevFormData) => ({
      ...prevFormData,
      [fieldName]: files, // Ensure it's always an array
    }));
    console.log(fieldName);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.building_name) {
      return toast.error("Please Select Building Name");
    }
    if (!formData.floor_name) {
      return toast.error("Please Select Floor Name!");
    }
    if (!formData.category_type_id) {
      return toast.error("Please select category");
    }
    if (!formData.heading) {
      return toast.error("Please provide title");
    }

    if ((formData.documents || []).length > 4) {
      return toast.error("You can upload maximum upto 4 images.");
    }
    try {
      // toast.loading("Please wait generating ticket!");
      const sendData = new FormData();
      sendData.append(
        "category_type_id",
        formData.category_type_id
      );
      setLoading(true);

      const toastId = toast.loading("Please wait... Ticket is creating");
      sendData.append("sub_category_id", formData.sub_category_id);
      sendData.append("text", formData.text);
      sendData.append("heading", formData.heading);
      sendData.append("of_phase", formData.of_phase);
      sendData.append("site_id", formData.site_id || siteID);
      sendData.append("assigned_to", formData.assigned_to);
      sendData.append("priority", formData.priority);
      sendData.append("building_name", formData.building_name);
      sendData.append("unit_id", formData.unit_id);
      sendData.append("floor_name", formData.floor_name);
      sendData.append("issue_type_id", formData.issue_type_id);
      sendData.append(
        "issue_related_to",
        formData.issue_related_to
      );
      sendData.append("complaint_type", formData.complaint_type);
      sendData.append(
        "complaint_mode_id",
        formData.complaint_mode_id
      );

      (formData.documents || []).forEach((file, index) => {
        sendData.append("documents[]", file);
        // console.log(documents)
      });
      const response = await postComplaintsDetails(sendData);
      // toast.success("Ticket created successfully", { id: toastId });

      // console.log(response);
      toast.dismiss();
      toast.success("Ticket Created Successfully", { id: toastId });
      navigate("/tickets");
    } catch (error) {
      console.error("Error submitting complaint:", error);
      toast.dismiss();
    }
    // finally{
    //   setLoading(false);
    // }
  };

  const handleReset = () => {
    setFormData({
      category_type_id: "",
      sub_category_id: "",
      priority: "",
      of_phase: "pms",
      heading: "",
      text: "",
      documents: [],
      building_name: "",
      unit_id: "",
      floor_name: "",
      assigned_to: "",
      issue_type_id: "",
      issue_related_to: "",
      complaint_type: "",
      complaint_mode_id: "",
    });

    setUnits([]);
    setTicketCategories([]);
    setFloor([]);
    setUnitName([]);
    setSelectedUser(null);
  };

  useEffect(() => {
    const footer = document.querySelector(".hideIt");

    const hideFooter = () => {
      if (window.innerWidth <= 786) {
        footer.classList.add("hide-on-small-screen");
      }
    };

    const handleMouseEnter = () => {
      if (window.innerWidth <= 786) {
        footer.classList.remove("hide-on-small-screen");
      }
    };

    const handleMouseLeave = () => {
      if (window.innerWidth <= 786) {
        footer.classList.add("hide-on-small-screen");
      }
    };
    setTimeout(hideFooter, 5000);
    footer.addEventListener("mouseenter", handleMouseEnter);
    footer.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      footer.removeEventListener("mouseenter", handleMouseEnter);
      footer.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);
  const themeColor = useSelector((state) => state.theme.color);
  const [createTicket, setCreateTicket] = useState("self");

  return (
    <section className="min-h-screen p-4 sm:p-0 flex flex-col md:flex-row">
      <div className="fixed hidden md:block left-0 top-0 h-full md:static md:h-auto md:flex-shrink-0">
        <Navbar />
      </div>
      <div className="flex justify-center overflow-x-auto w-full sm:w-full">
        <div className="border border-gray-400 rounded-md">
          <h2
            style={{ background: themeColor }}
            className="text-center text-xl font-semibold p-2 bg-black rounded-md text-white m-2"
          >
            Create Ticket
          </h2>
          {/* <div className="flex gap-5 my-5">
            <button
              className={`text-gray-600 border-2 p-1 px-5 rounded-md ${
                createTicket === "self"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-300 text-white"
              }`}
              onClick={() => setCreateTicket("self")}
            >
              Self
            </button>
            <button
              className={`text-gray-600 border-2 p-1 px-5 rounded-md ${
                createTicket === "tenant"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-300 text-white"
              }`}
              onClick={() => setCreateTicket("tenant")}
            >
              Occupant User
            </button>
            <button
              className={`text-gray-600 border-2 p-1 px-5 rounded-md ${
                createTicket === "FMUser"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-300 text-white"
              }`}
              onClick={() => setCreateTicket("FMUser")}
            >
              FM Team
            </button>
          </div> */}
          {createTicket === "self" && (
            <form
              className=" rounded-lg sm:w-[60rem] p-8 flex flex-col gap-5 mb-10"
              onSubmit={handleSubmit}
            >
              {/* Related To :*/}
              <div className="grid md:grid-cols-2  gap-4 ">
                {/* <div className="flex flex-col gap-3 md:flex-row justify-between items-center"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold">
                    Related To
                  </label>
                  <div className="grid grid-cols-2 items-center w-full">
                    <select
                      name="issue_type_id"
                      value={formData.issue_type_id}
                      onChange={handleRelatedToChange}
                      className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                    >
                      <option value="">Select Related To</option>

                      {issueTypes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Type of
                  </label>
                  <select
                    id="complaintType"
                    value={formData.complaint_type}
                    name="complaint_type"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        complaint_type: e.target.value,
                      })
                    }
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md "
                  >

                    <option value="">Select Issue Type</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Suggestion">Suggestion</option>

                    {showExtendedIssueTypes ? (
                      <>
                        <option value="Service Request">Service Request</option>
                        <option value="Enquiry">Enquiry</option>
                        <option value="Escalation">Escalation</option>
                      </>
                    ) : (
                      <option value="Request">Request</option>
                    )}
                  </select>
                </div>
                {/* <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Complaint Mode
                  </label>
                  <select
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md "
                    value={formData.complaint_mode_id}
                    name="complaint_mode_id"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        complaint_mode_id: e.target.value,
                      })
                    }
                  >
                    <option value="">Select Complaint Mode</option>
                    {complaintMode.map((complaint) => (
                      <option key={complaint.id} value={complaint.id}>
                        {complaint.name}
                      </option>
                    ))}
                  </select>
                </div> */}
                {/* </div> */}

                {/* Building details */}
                {/* <div className="flex sm:flex-row flex-col gap-3 sm:gap-0 justify-between items-center"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Building Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="builiding_name"
                    value={formData.building_name}
                    name="building_name"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Building</option>
                    {building?.map((build) => (
                      <option key={build.id} value={build.id}>
                        {build.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Floor Name */}
                <div className="grid grid-cols-2 items-center w-full">
                  <label htmlFor="" className="font-semibold">
                    Floor Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.floor_name}
                    name="floor_name"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Floor</option>
                    {floor?.map((floorId) => (
                      <option
                        key={floorId.id}
                        // onClick={() => console.log("checking-category")}
                        value={floorId.id}
                      >
                        {floorId.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* </div> */}

                {/* <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-0 justify-between "> */}
                <div className="grid grid-cols-2 items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Unit Name
                  </label>

                  <select
                    id="six"
                    value={formData.unit_id}
                    name="unit_id"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Unit </option>
                    {unitName?.map((floor) => (
                      <option key={floor.id} value={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={handleChange}
                    id="priority"
                    name="priority"
                    className=" p-1 max-w-44 w-44  border-gray-500 border rounded-md px-4"
                  >
                    <option value="">Select Priority</option>
                    <option value="P1">P1</option>
                    <option value="P2">P2</option>
                    <option value="P3">P3</option>
                    <option value="P4">P4</option>
                    <option value="P5">P5</option>
                  </select>
                </div>
                {/* </div> */}

                {/* <div className="flex sm:grid sm:grid-cols-2 flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="two"
                    value={formData.category_type_id}
                    name="category_type_id"
                    onChange={handleChange}
                    className="border p-1 px-4 max-w-44 w-44 grid border-gray-500 rounded-md"
                  >
                    <option value="">Select Category</option>
                    {ticketCategories?.map((category) => (
                      <option
                        onClick={() => console.log("checking-category")}
                        value={category.id}
                        key={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Sub Category
                  </label>
                  <select
                    id="five"
                    value={formData.sub_category_id}
                    name="sub_category_id"
                    onChange={handleChange}
                    className="border p-1 px-4 max-w-44 w-44 grid border-gray-500 rounded-md"
                  >
                    <option value="">Sub Category</option>
                    {units?.map((floor) => (
                      <option value={floor.id} key={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 ">
                  <label htmlFor="" className=" font-semibold ">
                    Assigned To
                  </label>
                  <select
                    value={formData.assigned_to || ""}
                    name="assigned_to"
                    onChange={(e) =>
                      setFormData({ ...formData, assigned_to: e.target.value })
                    }
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Assign To</option>
                    {assignedUser?.map((assign) => (
                      <option key={assign.id} value={assign.id}>
                        {assign.firstname} {assign.lastname}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                {/* Category, Sub Category, Assigned To, Priority */}
                {/* <div className="flex flex-col sm:flex-row items-center justify-between"> */}
                {/* </div> */}
                {/* <div className="flex sm:block my-5 sm:flex-row items-center justify-center"> */}
                <div className="flex flex-col justify-around">
                  <label
                    htmlFor=""
                    className="font-semibold my-2 flex justify-start"
                  >
                    Title <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="heading"
                    placeholder="Enter Title"
                    rows=""
                    cols={25}
                    value={formData.heading}
                    onChange={handleChange}
                    className="border px-2 rounded-md flex flex-auto border-black w-full"
                  ></textarea>
                </div>
                {/* </div> */}
              </div>

              {/* Description */}
              {/* <div className="flex sm:block sm:flex-row items-center justify-center"> */}
              <div className="flex flex-col justify-around ">
                <label htmlFor="" className="font-semibold">
                  Description
                </label>
                <textarea
                  name="text"
                  placeholder=" Describe your concern!"
                  id=""
                  cols="25"
                  rows="3"
                  className="border border-black rounded-md px-2"
                  value={formData.text}
                  onChange={handleChange}
                />
              </div>
              <div>
                <p className="border-b border-black my-1 font-semibold">
                  Attachment
                </p>
                <FileInputBox
                  handleChange={(files) => handleFileChange(files, "documents")}
                  fieldName={"documents"}
                  isMulti={true}
                />
              </div>

              {/* Submit and Reset Buttons */}
              <div className="flex gap-5 justify-center items-center my-4">
                <button
                  type="submit"
                  className="bg-green-400 text-white  font-semibold py-2 px-4 rounded-md flex items-center gap-2"
                >
                  <FaCheck /> Submit
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="bg-red-400 text-white font-semibold py-2 px-4 rounded-md flex items-center gap-2"
                >
                  <MdClose /> Reset
                </button>
              </div>
            </form>
          )}
          {createTicket === "tenant" && (
            <form
              className=" rounded-lg sm:w-[60rem] p-8 flex flex-col gap-5 mb-10"
              onSubmit={handleSubmit}
            >
              <div className="grid grid-cols-2 border-b py-3">
                <label className="font-medium">User:</label>
                <Select
                  name="user"
                  options={users}
                  className="basic-single-select pr-5 text-black"
                  classNamePrefix="select"
                  placeholder="Select a user..."
                  value={selectedUser} // Set the value from state
                  onChange={handleUserChange} // Update selected value on change
                />
              </div>
              {/* Related To :*/}
              <div className="grid md:grid-cols-2  gap-4 ">
                {/* <div className="flex flex-col gap-3 md:flex-row justify-between items-center"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold">
                    Related To
                  </label>
                  <select
                    value={formData.issue_type_id}
                    name="issue_type_id"
                    onChange={handleRelatedToChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Related To</option>
                    {issueTypes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Type of
                  </label>
                  <select
                    id="complaintType"
                    value={formData.complaint_type}
                    name="complaint_type"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        complaint_type: e.target.value,
                      })
                    }
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md "
                  >
                    <option value="">Select Issue Type</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Suggestion">Suggestion</option>
                    <option value="Request">Request</option>
                  </select>
                </div>
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Complaint Mode
                  </label>
                  <select
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md "
                    value={formData.complaint_mode}
                    name="complaint_mode"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        complaint_mode: e.target.value,
                      })
                    }
                  >
                    <option value="">Select Complaint Mode</option>
                    {complaintMode.map((complaint) => (
                      <option key={complaint.id} value={complaint.name}>
                        {complaint.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* </div> */}

                {/* Building details */}
                {/* <div className="flex sm:flex-row flex-col gap-3 sm:gap-0 justify-between items-center"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Building Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="builiding_name"
                    value={formData.building_name}
                    name="building_name"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Building</option>
                    {building?.map((build) => (
                      <option key={build.id} value={build.id}>
                        {build.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Floor Name */}
                <div className="grid grid-cols-2 items-center w-full">
                  <label htmlFor="" className="font-semibold">
                    Floor Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.floor_name}
                    name="floor_name"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Floor</option>
                    {floor?.map((floorId) => (
                      <option
                        key={floorId.id}
                        // onClick={() => console.log("checking-category")}
                        value={floorId.id}
                      >
                        {floorId.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* </div> */}

                {/* <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-0 justify-between "> */}
                <div className="grid grid-cols-2 items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Unit Name
                  </label>

                  <select
                    id="six"
                    value={formData.unit_id}
                    name="unit_id"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Unit </option>
                    {unitName?.map((floor) => (
                      <option key={floor.id} value={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={handleChange}
                    id="priority"
                    name="priority"
                    className=" p-1 max-w-44 w-44  border-gray-500 border rounded-md px-4"
                  >
                    <option value="">Select Priority</option>
                    <option value="P1">P1</option>
                    <option value="P2">P2</option>
                    <option value="P3">P3</option>
                    <option value="P4">P4</option>
                    <option value="P5">P5</option>
                  </select>
                </div>
                {/* </div> */}

                {/* <div className="flex sm:grid sm:grid-cols-2 flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="two"
                    value={formData.category_type_id}
                    name="category_type_id"
                    onChange={handleChange}
                    className="border p-1 px-4 max-w-44 w-44 grid border-gray-500 rounded-md"
                  >
                    <option value="">Select Category</option>
                    {ticketCategories?.map((category) => (
                      <option
                        onClick={() => console.log("checking-category")}
                        value={category.id}
                        key={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Sub Category
                  </label>
                  <select
                    id="five"
                    value={formData.sub_category_id}
                    name="sub_category_id"
                    onChange={handleChange}
                    className="border p-1 px-4 max-w-44 w-44 grid border-gray-500 rounded-md"
                  >
                    <option value="">Sub Category</option>
                    {units?.map((floor) => (
                      <option value={floor.id} key={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 ">
                  <label htmlFor="" className=" font-semibold ">
                    Assigned To
                  </label>
                  <select
                    value={formData.assigned_to || ""}
                    name="assigned_to"
                    onChange={(e) =>
                      setFormData({ ...formData, assigned_to: e.target.value })
                    }
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Assign To</option>
                    {assignedUser?.map((assign) => (
                      <option key={assign.id} value={assign.id}>
                        {assign.firstname} {assign.lastname}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                {/* Category, Sub Category, Assigned To, Priority */}
                {/* <div className="flex flex-col sm:flex-row items-center justify-between"> */}
                {/* </div> */}
                {/* <div className="flex sm:block my-5 sm:flex-row items-center justify-center"> */}
                <div className="flex flex-col justify-around">
                  <label
                    htmlFor=""
                    className="font-semibold my-2 flex justify-start"
                  >
                    Title <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="heading"
                    placeholder="Enter Title"
                    rows=""
                    cols={25}
                    value={formData.heading}
                    onChange={handleChange}
                    className="border px-2 rounded-md flex flex-auto border-black w-full"
                  ></textarea>
                </div>
                {/* </div> */}
              </div>

              {/* Description */}
              {/* <div className="flex sm:block sm:flex-row items-center justify-center"> */}
              <div className="flex flex-col justify-around ">
                <label htmlFor="" className="font-semibold">
                  Description
                </label>
                <textarea
                  name="text"
                  placeholder=" Describe your concern!"
                  id=""
                  cols="25"
                  rows="3"
                  className="border border-black rounded-md px-2"
                  value={formData.text}
                  onChange={handleChange}
                />
              </div>
              {/* </div> */}

              {/* File Input */}
              <FileInput
                handleFileChange={(event) => handleFileChange(event)}
                multiple
              />
              {/* <input
                type="file"
                onChange={(event) => handleFileChange(event, "documents")}
                className="file:bg-black file:text-white file:rounded-full file:p-2 file:px-4 file:font-semibold bg-gray-300 p-2 rounded-full"
                multiple
              /> */}
              <div>
                {attachments.map((file, index) => (
                  <div key={index}>
                    {/* <p className="text-green">File Name: {file.name}</p> */}
                  </div>
                ))}
              </div>

              {/* Submit and Reset Buttons */}
              <div className="flex gap-5 justify-center items-center my-4">
                <button
                  type="submit"
                  className="bg-green-400 text-white hover:bg-gray-700 font-semibold text-xl py-2 px-4 rounded flex items-center gap-2"
                >
                  <FaCheck /> Submit
                </button>
                <button
                  type="reset"
                  className="bg-gray-400 text-black hover:bg-black hover:text-white font-semibold text-xl py-2 px-4 rounded"
                  onClick={handleReset}
                >
                  Reset
                </button>
              </div>
            </form>
          )}
          {createTicket === "FMUser" && (
            <form
              className=" rounded-lg sm:w-[60rem] p-8 flex flex-col gap-5 mb-10"
              onSubmit={handleSubmit}
            >
              <div className="grid grid-cols-2 border-b py-3">
                <label className="font-medium">User:</label>
                <Select
                  name="user"
                  options={users}
                  className="basic-single-select pr-5 text-black"
                  classNamePrefix="select"
                  placeholder="Select a user..."
                />
              </div>
              {/* Related To :*/}
              <div className="grid md:grid-cols-2  gap-4 ">
                {/* <div className="flex flex-col gap-3 md:flex-row justify-between items-center"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold">
                    Related To
                  </label>
                  <select
                    value={formData.issue_type_id}
                    name="issue_type_id"
                    onChange={handleRelatedToChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Related To</option>
                    {issueTypes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Type of
                  </label>
                  <select
                    id="complaintType"
                    value={formData.complaint_type}
                    name="complaint_type"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        complaint_type: e.target.value,
                      })
                    }
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md "
                  >
                    <option value="">Select Issue Type</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Suggestion">Suggestion</option>
                    <option value="Request">Request</option>
                  </select>
                </div>

                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Complaint Mode
                  </label>
                  <select
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md "
                    value={formData.complaint_mode}
                    name="complaint_mode"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        complaint_mode: e.target.value,
                      })
                    }
                  >
                    <option value="">Select Complaint Mode</option>
                    {complaintMode.map((complaint) => (
                      <option key={complaint.id} value={complaint.name}>
                        {complaint.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* </div> */}

                {/* Building details */}
                {/* <div className="flex sm:flex-row flex-col gap-3 sm:gap-0 justify-between items-center"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Building Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="builiding_name"
                    value={formData.building_name}
                    name="building_name"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Building</option>
                    {building?.map((build) => (
                      <option key={build.id} value={build.id}>
                        {build.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Floor Name */}
                <div className="grid grid-cols-2 items-center w-full">
                  <label htmlFor="" className="font-semibold">
                    Floor Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.floor_name}
                    name="floor_name"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Floor</option>
                    {floor?.map((floorId) => (
                      <option
                        key={floorId.id}
                        // onClick={() => console.log("checking-category")}
                        value={floorId.id}
                      >
                        {floorId.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* </div> */}

                {/* <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-0 justify-between "> */}
                <div className="grid grid-cols-2 items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Unit Name
                  </label>

                  <select
                    id="six"
                    value={formData.unit_id}
                    name="unit_id"
                    onChange={buildingChange}
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Unit </option>
                    {unitName?.map((floor) => (
                      <option key={floor.id} value={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={handleChange}
                    id="priority"
                    name="priority"
                    className=" p-1 max-w-44 w-44  border-gray-500 border rounded-md px-4"
                  >
                    <option value="">Select Priority</option>
                    <option value="P1">P1</option>
                    <option value="P2">P2</option>
                    <option value="P3">P3</option>
                    <option value="P4">P4</option>
                    <option value="P5">P5</option>
                  </select>
                </div>
                {/* </div> */}

                {/* <div className="flex sm:grid sm:grid-cols-2 flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0"> */}
                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="two"
                    value={formData.category_type_id}
                    name="category_type_id"
                    onChange={handleChange}
                    className="border p-1 px-4 max-w-44 w-44 grid border-gray-500 rounded-md"
                  >
                    <option value="">Select Category</option>
                    {ticketCategories?.map((category) => (
                      <option
                        onClick={() => console.log("checking-category")}
                        value={category.id}
                        key={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2  items-center w-full">
                  <label htmlFor="" className="font-semibold ">
                    Sub Category
                  </label>
                  <select
                    id="five"
                    value={formData.sub_category_id}
                    name="sub_category_id"
                    onChange={handleChange}
                    className="border p-1 px-4 max-w-44 w-44 grid border-gray-500 rounded-md"
                  >
                    <option value="">Sub Category</option>
                    {units?.map((floor) => (
                      <option value={floor.id} key={floor.id}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 ">
                  <label htmlFor="" className=" font-semibold ">
                    Assigned To
                  </label>
                  <select
                    value={formData.assigned_to || ""}
                    name="assigned_to"
                    onChange={(e) =>
                      setFormData({ ...formData, assigned_to: e.target.value })
                    }
                    className="border p-1 px-4 max-w-44 w-44 border-gray-500 rounded-md"
                  >
                    <option value="">Select Assign To</option>
                    {assignedUser?.map((assign) => (
                      <option key={assign.id} value={assign.id}>
                        {assign.firstname} {assign.lastname}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                {/* Category, Sub Category, Assigned To, Priority */}
                {/* <div className="flex flex-col sm:flex-row items-center justify-between"> */}
                {/* </div> */}
                {/* <div className="flex sm:block my-5 sm:flex-row items-center justify-center"> */}
                <div className="flex flex-col justify-around">
                  <label
                    htmlFor=""
                    className="font-semibold my-2 flex justify-start"
                  >
                    Title <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="heading"
                    placeholder="Enter Title"
                    rows=""
                    cols={25}
                    value={formData.heading}
                    onChange={handleChange}
                    className="border px-2 rounded-md flex flex-auto border-black w-full"
                  ></textarea>
                </div>
                {/* </div> */}
              </div>

              {/* Description */}
              {/* <div className="flex sm:block sm:flex-row items-center justify-center"> */}
              <div className="flex flex-col justify-around ">
                <label htmlFor="" className="font-semibold">
                  Description
                </label>
                <textarea
                  name="text"
                  placeholder=" Describe your concern!"
                  id=""
                  cols="25"
                  rows="3"
                  className="border border-black rounded-md px-2"
                  value={formData.text}
                  onChange={handleChange}
                />
              </div>
              {/* </div> */}

              {/* File Input */}
              <FileInput
                handleFileChange={(event) => handleFileChange(event)}
                multiple
              />
              {/* <input
                type="file"
                onChange={(event) => handleFileChange(event, "documents")}
                className="file:bg-black file:text-white file:rounded-full file:p-2 file:px-4 file:font-semibold bg-gray-300 p-2 rounded-full"
                multiple
              /> */}
              <div>
                {attachments.map((file, index) => (
                  <div key={index}>
                    {/* <p className="text-green">File Name: {file.name}</p> */}
                  </div>
                ))}
              </div>

              {/* Submit and Reset Buttons */}
              <div className="flex gap-5 justify-center items-center my-4">
                <button
                  type="submit"
                  className="bg-black text-white hover:bg-gray-700 font-semibold text-xl py-2 px-4 rounded"
                >
                  Submit
                </button>
                <button
                  type="reset"
                  className="bg-gray-400 text-black hover:bg-black hover:text-white font-semibold text-xl py-2 px-4 rounded"
                  onClick={handleReset}
                >
                  Reset
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default CreateTicket;