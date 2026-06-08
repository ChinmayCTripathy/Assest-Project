"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";



export default function OverstockAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const router = useRouter();

  const [items, setItems] = useState<any[]>([]);
  const [filteredItems, setFilteredItems] = useState<any[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  // Form fields
  const [fromLocation, setFromLocation] = useState("");
  const [toDistrict, setToDistrict] = useState("");
  const [toBlock, setToBlock] = useState("");
  const [initiatedBy, setInitiatedBy] = useState("");
  const [date, setDate] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [maxLimit, setMaxLimit] = useState("");
  const [remark, setRemark] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [enterLocation, setEnterLocation] = useState("");
  const [warehouseItems, setWarehouseItems] = useState<any[]>([]);
  const [selectedLocationDropdown, setSelectedLocationDropdown] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );



  // Odisha Districts (30) - Alphabetical
  const districts = [
    "Angul", "Balangir", "Balasore", "Bargarh", "Bhadrak", "Boudh", "Cuttack",
    "Deogarh", "Dhenkanal", "Gajapati", "Ganjam", "Jagatsinghpur", "Jajpur",
    "Jharsuguda", "Kalahandi", "Kandhamal", "Kendrapara", "Kendujhar",
    "Khordha", "Koraput", "Malkangiri", "Mayurbhanj", "Nabarangpur",
    "Nayagarh", "Nuapada", "Puri", "Rayagada", "Sambalpur", "Subarnapur", "Sundargarh"
  ];

  // Complete 314 Blocks of Odisha – District-wise (Official)
  const blocksByDistrict: Record<string, string[]> = {
    Angul: ["Angul", "Athamallik", "Banarpal", "Chhendipada", "Kaniha", "Kishorenagar", "Pallahara", "Talcher"],
    Balangir: ["Agalpur", "Belpada", "Bongomunda", "Deogaon", "Gudvella", "Loisingha", "Muribahal", "Patnagarh", "Puintala", "Saintala", "Titilagarh", "Turekela", "Bangomunda", "Khaprakhol"],
    Balasore: ["Bahanaga", "Balasore", "Baliapal", "Basta", "Bhogarai", "Jaleswar", "Khaira", "Nilgiri", "Oupada", "Remuna", "Simulia", "Soro"],
    Bargarh: ["Ambabhona", "Attabira", "Barpali", "Bargarh", "Bhatli", "Bheden", "Bijepur", "Gaisilet", "Padampur", "Paikmal", "Rajborasambar", "Sohela"],
    Bhadrak: ["Basudevpur", "Bhandaripokhari", "Bhadrak", "Bonth", "Chandabali", "Dhamnagar", "Tihidi"],
    Boudh: ["Boudh", "Harbhanga", "Kantamal"],
    Cuttack: ["Athagarh", "Badamba", "Banki", "Banki-Dampara", "Baranga", "Cuttack Sadar", "Dompara", "Kantapada", "Mahanga", "Niali", "Nischintakoili", "Salipur", "Tangi-Chowdwar", "Tigiria"],
    Deogarh: ["Barkote", "Reamal", "Tileibani"],
    Dhenkanal: ["Bhuban", "Dhenkanal Sadar", "Gondia", "Hindol", "Kamakhyanagar", "Kankadahad", "Odapada", "Parjang"],
    Gajapati: ["Gosani", "Gumma", "Kashinagara", "Mohana", "Nuagada", "Rayagada", "R. Udayagiri"],
    Ganjam: ["Aska", "Beguniapada", "Bellaguntha", "Bhanjanagar", "Buguda", "Chatrapur", "Chikiti", "Dharakote", "Digapahandi", "Ganjam", "Hinjilicut", "Jagannathprasad", "Kabisuryanagar", "Khalikote", "Kukudakhandi", "Patrapur", "Polasara", "Purusottampur", "Rangeilunda", "Sanakhemundi", "Sheragada", "Surada"],
    Jagatsinghpur: ["Balikuda", "Biridi", "Ersama", "Jagatsinghpur", "Kujang", "Naugaon", "Raghunathpur", "Tirtol"],
    Jajpur: ["Badachana", "Bari", "Binjharpur", "Dangadi", "Dasarathpur", "Dharmasala", "Jajpur", "Korei", "Rasulpur", "Sukinda"],
    Jharsuguda: ["Jharsuguda", "Kirmira", "Kolabira", "Laikera", "Lakhanpur"],
    Kalahandi: ["Bhawanipatna", "Dharamgarh", "Golamunda", "Jaipatna", "Junagarh", "Kalampur", "Karlamunda", "Kesinga", "Kokasara", "Lanjigarh", "M. Rampur", "Narla", "Th. Rampur"],
    Kandhamal: ["Baliguda", "Chakapada", "Daringbadi", "G. Udayagiri", "K. Nuagam", "Kotagarh", "Phiringia", "Phulbani", "Raikia", "Tikabali", "Tumudibandh", "Khajuripada"],
    Kendrapara: ["Aul", "Derabish", "Garadpur", "Kendrapara", "Mahakalapada", "Marshaghai", "Pattamundai", "Rajkanika", "Rajnagar"],
    Kendujhar: ["Anandapur", "Banspal", "Champua", "Ghasipura", "Ghatgaon", "Harichandanpur", "Hatadihi", "Jhumpura", "Joda", "Kendujhar Sadar", "Patna", "Saharpada", "Telkoi"],
    Khordha: ["Balipatna", "Balianta", "Banapur", "Begunia", "Bhubaneswar", "Bolagarh", "Chilika", "Jatni", "Khordha", "Tangi"],
    Koraput: ["Bandhugaon", "Boipariguda", "Borigumma", "Damanjodi", "Dasmanthpur", "Jeypore", "Koraput", "Kotpad", "Kundra", "Lamtaput", "Laxmipur", "Narayanpatna", "Nandapur", "Pottangi"],
    Malkangiri: ["Kalimela", "Khairput", "Korukonda", "Malkangiri", "Mathili", "Motu", "Podia"],
    Mayurbhanj: ["Bahalda", "Bangiriposi", "Baripada", "Betanati", "Bijatola", "Bisoi", "Gopabandhunagar", "Jamda", "Jashipur", "Kaptipada", "Karanjia", "Khunta", "Koliana", "Kuliana", "Kusumi", "Morada", "Rairangpur", "Raruan", "Rasgovindpur", "Samakhunta", "Saraskana", "Sukruli", "Suliapada", "Thakurmunda", "Tiringi", "Udala"],
    Nabarangpur: ["Chandahandi", "Dabugam", "Jharigam", "Kosagumuda", "Nabarangpur", "Nandahandi", "Papadahandi", "Raighar", "Tentulikhunti", "Umerkote"],
    Nayagarh: ["Bhapur", "Daspalla", "Gania", "Khandapada", "Nayagarh", "Nuagaon", "Odagaon", "Ranpur"],
    Nuapada: ["Boden", "Khariar", "Komna", "Nuapada", "Sinapali"],
    Puri: ["Astaranga", "Brahmagiri", "Delanga", "Gop", "Kakatpur", "Kanas", "Konark", "Krushnaprasad", "Nimapada", "Pipili", "Puri Sadar"],
    Rayagada: ["Bissamcuttack", "Chandrapur", "Gudari", "Gunupur", "Kalyansinghpur", "Kashipur", "Kolnara", "Muniguda", "Padmapur", "Ramanaguda", "Rayagada"],
    Sambalpur: ["Bamra", "Burla", "Dhankauda", "Jamankira", "Jujomura", "Kuchinda", "Maneswar", "Naktideul", "Rairakhol"],
    Subarnapur: ["Birmaharajpur", "Binka", "Dunguripali", "Sonepur", "Tarabha", "Ullunda"],
    Sundargarh: ["Balisankara", "Baneigarh", "Bisra", "Bonaigarh", "Gurundia", "Hemgiri", "Koida", "Kutra", "Lahunipara", "Lathikata", "Lephripara", "Nuagaon", "Rajgangpur", "Rourkela", "Subdega", "Sundargarh", "Tangarpali"]
  };

  const getBlocks = (district: string): string[] => {
    return blocksByDistrict[district as keyof typeof blocksByDistrict] || ["No blocks available"];
  };

  const handleDownloadExcel = () => {
    if (!items.length) {
      alert("No data available to download.");
      return;
    }

    const excelData = items.map((item, index) => ({
      "Sl No": index + 1,
      "Item Name": item.name || "",
      "Category": item.category || "",
      "Current Stock": item.currentStock || 0,
      "Max Limit": item.maxLimit || 0,
      "Overstock Quantity":
        (item.currentStock || 0) - (item.maxLimit || 0),
      "Location": item.location || "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Overstock Items");

    XLSX.writeFile(
      workbook,
      `overstock-alerts-${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Pre-fill initiatedBy with current user
  useEffect(() => {
    const user = typeof window !== "undefined"
      ? sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "Current User"
      : "Current User";
    setInitiatedBy(user);
  }, []);

  // Load overstock data
  useEffect(() => {
    const load = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/inventory/overstock`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        if (!res.ok) throw new Error("Failed to load overstock data");
        const data = await res.json();
        setItems(data || []);
        setFilteredItems(data || []);
      } catch (err) {
        console.error(err);
        setMessage("Failed to load overstock items.");
      }
    };
    if (base) load();
  }, [base]);

  // Load warehouse data for locations and statuses
  useEffect(() => {
    const loadWarehouse = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/inventory/warehouse`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        if (!res.ok) throw new Error("Failed to load warehouse inventory");
        const data = await res.json();
        setWarehouseItems(data || []);
      } catch (err) {
        console.error("Failed to load warehouse data:", err);
      }
    };
    if (base) loadWarehouse();
  }, [base]);

  // Search filter (includes category)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredItems(items);
      return;
    }
    const query = searchQuery.toLowerCase();
    const results = items.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.category && item.category.toLowerCase().includes(query)) ||
        (item.location && item.location.toLowerCase().includes(query))
    );
    setFilteredItems(results);
  }, [searchQuery, items]);

  // Find all distinct locations in warehouse inventory, excluding the selectedItem's current location
  const otherLocs = selectedItem
    ? Array.from(
        new Set(
          warehouseItems
            .map((i) => i.location)
            .filter((loc) => loc && loc !== selectedItem.location)
        )
      )
    : [];

  const getStatusForLocation = (locName: string) => {
    if (!selectedItem) return "no-stock";
    const matches = warehouseItems.filter(
      (i) =>
        i.location === locName &&
        i.name.toLowerCase() === selectedItem.name.toLowerCase()
    );
    if (matches.length === 0) return "no-stock";
    
    const totalQty = matches.reduce((sum, i) => sum + (i.quantity || 0), 0);
    const minLevel = matches[0].minLevel ?? matches[0].minRequired ?? 0;
    const maxLimit = matches[0].maxLimit ?? 0;

    if (totalQty === 0) return "no-stock";
    if (totalQty < minLevel) return "low-stock";
    if (maxLimit > 0 && totalQty > maxLimit) return "overstocked";
    return "in-stock";
  };

  const formatStatusLabel = (status: string) => {
    if (status === "in-stock") return "In Stock";
    if (status === "no-stock") return "No Stock";
    if (status === "low-stock") return "Low Stock";
    if (status === "overstocked") return "Overstocked";
    return status;
  };

  const handleLocationSelect = (loc: string) => {
    setSelectedLocationDropdown(loc);
    if (loc === "other") {
      setEnterLocation("");
      setToDistrict("");
      setToBlock("");
      return;
    }

    setEnterLocation(loc);

    // Auto-parse district and block
    const matchedDistrict = districts.find(d => 
      loc.toLowerCase().includes(d.toLowerCase())
    );
    if (matchedDistrict) {
      setToDistrict(matchedDistrict);
      const blocks = blocksByDistrict[matchedDistrict] || [];
      const matchedBlock = blocks.find(b => 
        loc.toLowerCase().includes(b.toLowerCase())
      );
      if (matchedBlock) {
        setToBlock(matchedBlock);
      } else {
        setToBlock("");
      }
    } else {
      setToDistrict("");
      setToBlock("");
    }
  };

  const openModal = (item: any) => {
    setSelectedItem(item);
    setFromLocation(item.location || "");
    setToDistrict("");
    setToBlock("");
    setSelectedLocationDropdown("");
    setEnterLocation("");
    setDate(new Date().toISOString().split("T")[0]);
    setItemName(item.name);
    setQuantity(String(item.currentStock - item.maxLimit)); // Overstock amount
    setMaxLimit(String(item.maxLimit));
    setRemark("");
    setUploadedFile(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  const handleSave = async () => {
    // Required fields validation
    if (
      !itemName.trim() ||
      !fromLocation.trim() ||
      !toDistrict ||
      !toBlock ||
      !quantity.trim() ||
      !date ||
      !enterLocation.trim()
    ) {
      setMessage("Please fill all required fields.");
      return;
    }

    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      setMessage("Quantity must be a number greater than 0.");
      return;
    }

    const overstockAmt = (selectedItem?.currentStock || 0) - (selectedItem?.maxLimit || 0);
    if (qty > overstockAmt) {
      setMessage(`Cannot exceed overstock quantity (${overstockAmt}).`);
      return;
    }

    try {
      const payload = {
        itemId: selectedItem.id,
        name: itemName.trim(),
        quantity: qty,
        fromLocation: fromLocation.trim(),
        toLocation: enterLocation.trim(),
        toDistrict,
        toBlock,
        initiatedBy: initiatedBy.trim() || "Unknown",
        date,
        maxLimit: maxLimit || 0,
        remark: remark.trim(),
      };

      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const response = await fetch(`${base}/inventory/redistribute`, {
        method: "POST",
        headers: {
          "ngrok-skip-browser-warning": "true",
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Backend error response:", errText);
        throw new Error(errText || "Redistribution failed");
      }

      const result = await response.json();
      const challanId = result.challanId || result.id || "new";

      setMessage(`"${itemName}" redistributed successfully. Challan generated.`);
      closeModal();
      router.push(`/admin/challans?highlight=${challanId}`);
    } catch (err: any) {
      console.error("Redistribution error:", err);
      setMessage(err.message || "Failed to save redistribution. Please try again.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Overstock Alerts"
        subtitle="Items exceeding optimal stock levels"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="border-2 border-amber-100 bg-amber-50 p-6">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Overstock Items ({filteredItems.length})
            </h3>
            <p className="text-sm text-amber-700 mt-1">
              Items above maximum recommended limit
            </p>
          </div>

          <button
            onClick={handleDownloadExcel}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition"
          >
            <Download className="h-4 w-4" />
            Download Excel
          </button>

        </div>


        <div className="mb-4">
          <div className="relative max-w-md">
            <input
              type="text"
              placeholder="Search by item name, category, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 pl-10 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 text-sm bg-white"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm border ${message.includes("successfully")
            ? "bg-green-100 text-green-800 border-green-300"
            : "bg-red-100 text-red-800 border-red-300"
            }`}>
            {message}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b-2 border-amber-200 text-left text-slate-600 font-medium">
                <th className="px-3 py-2 w-12">S.No</th>
                <th className="px-3 py-2.5">Item Name</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Current Quantity</th>
                <th className="px-3 py-2.5">Overstock Qty</th>
                <th className="px-3 py-2.5">Max Limit</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                    {searchQuery ? "No matching overstock items." : "No overstock items found."}
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => {

                  const overstockAmount = (item.currentStock || 0) - (item.maxLimit || 0);
                  return (
                    <tr key={item.name} className="hover:bg-amber-50/50">
                      <td className="px-3 py-3">{(currentPage - 1) * itemsPerPage + filteredItems.indexOf(item) % itemsPerPage + 1}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900">{item.name}</td>
                      <td className="px-3 py-3 text-slate-700">{item.category || "-"}</td>
                      <td className="px-3 py-3 font-bold text-slate-900">{item.currentStock || 0}</td>
                      <td className="px-3 py-3 font-bold text-red-600">
                        {overstockAmount > 0 ? overstockAmount : 0}
                      </td>
                      <td className="px-3 py-3 text-slate-700">{item.maxLimit || "-"}</td>
                      <td className="px-3 py-3 text-amber-700">{item.location || "N/A"}</td>
                      <td className="px-3 py-3 text-center">
                        <button
                          onClick={() => openModal(item)}
                          className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 transition"
                        >
                          Redistribute
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {filteredItems.length > itemsPerPage && (
            <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
              {/* Showing X–Y of Z */}
              <div className="text-sm text-slate-700">
                Showing{" "}
                <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span>–
                <span className="font-semibold">
                  {Math.min(currentPage * itemsPerPage, filteredItems.length)}
                </span>{" "}
                of <span className="font-semibold">{filteredItems.length}</span> items
              </div>

              {/* Pagination buttons */}
              <div className="flex items-center gap-2">
                {/* Previous button */}
                <button
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="rounded border px-2 py-1 disabled:opacity-50"
                >
                  Previous
                </button>

                {/* Sliding page numbers (max 3) */}
                {(() => {
                  const maxVisible = 3;
                  let startPage = Math.max(currentPage - 1, 1);
                  let endPage = Math.min(startPage + maxVisible - 1, totalPages);

                  if (endPage - startPage + 1 < maxVisible) {
                    startPage = Math.max(endPage - maxVisible + 1, 1);
                  }

                  return Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`rounded border px-3 py-1 ${currentPage === page
                        ? "bg-[#00133c] text-white"
                        : "bg-white hover:bg-slate-100"
                        }`}
                    >
                      {page}
                    </button>
                  ));
                })()}

                {/* Next button */}
                <button
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="rounded border px-2 py-1 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}

        </div>

      </Card>

      {/* Redistribution Modal with Auto-filled Category & Location */}
      {isModalOpen && selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-2"
          onClick={closeModal}
        >
          <div
            className="relative w-full max-w-lg mx-4 rounded-xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close (X) Button */}
            <button
              onClick={closeModal}
              className="absolute top-2.5 right-3 text-slate-500 text-lg font-bold"
              aria-label="Close"
            >
              ✕
            </button>

            <h2 className="text-lg font-bold text-slate-900 mb-3 text-center">
              Redistribute Item
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {/* Item Name */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Item Name
                </label>
                <input
                  type="text"
                  value={itemName}
                  readOnly
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 cursor-not-allowed"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Category
                </label>
                <input
                  type="text"
                  value={selectedItem.category || "N/A"}
                  readOnly
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 cursor-not-allowed"
                />
              </div>

              {/* Current Location */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Current Location
                </label>
                <input
                  type="text"
                  value={fromLocation}
                  readOnly
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 cursor-not-allowed"
                />
              </div>

              {/* Select Location Dropdown */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Select Location *
                </label>
                <select
                  value={selectedLocationDropdown}
                  onChange={(e) => handleLocationSelect(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500 bg-white"
                >
                  <option value="">Select Destination</option>
                  {otherLocs.map((loc) => {
                    const status = getStatusForLocation(loc);
                    return (
                      <option key={loc} value={loc}>
                        {loc} ({formatStatusLabel(status)})
                      </option>
                    );
                  })}
                  <option value="other">Other (Enter manually)</option>
                </select>
              </div>

              {/* Enter Custom Location */}
              {selectedLocationDropdown === "other" && (
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-0.5">
                    Enter Custom Location *
                  </label>
                  <input
                    type="text"
                    value={enterLocation}
                    onChange={(e) => setEnterLocation(e.target.value)}
                    placeholder="Enter specific location name"
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              )}

              {/* To District */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  To District *
                </label>
                <select
                  value={toDistrict}
                  onChange={(e) => {
                    setToDistrict(e.target.value);
                    setToBlock("");
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500 bg-white"
                >
                  <option value="">Select District</option>
                  {districts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              </div>

              {/* To Block */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  To Block *
                </label>
                <select
                  value={toBlock}
                  onChange={(e) => setToBlock(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500 bg-white"
                >
                  <option value="">Select Block</option>
                  {toDistrict &&
                    getBlocks(toDistrict).map((block) => (
                      <option key={block} value={block}>
                        {block}
                      </option>
                    ))}
                </select>
              </div>

              {/* Initiated By */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Initiated By *
                </label>
                <input
                  type="text"
                  value={initiatedBy}
                  onChange={(e) => setInitiatedBy(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Date */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Date *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Quantity */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Quantity *
                </label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  min="1"
                  max={selectedItem.currentStock - selectedItem.maxLimit}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Max Limit */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Max Limit
                </label>
                <input
                  type="number"
                  value={maxLimit}
                  readOnly
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 cursor-not-allowed"
                />
              </div>

              {/* Remark (FULL WIDTH) */}
              <div className="col-span-2">
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Remark
                </label>
                <textarea
                  rows={2}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 focus:ring-1 focus:ring-amber-500 resize-none"
                />
              </div>

              {/* Attachment */}
              <div>
                <label className="block font-semibold text-slate-700 mb-0.5">
                  Attachment
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(e) =>
                    setUploadedFile(e.target.files?.[0] || null)
                  }
                  className="w-full text-xs"
                />
                {uploadedFile && (
                  <p className="mt-1 text-xs text-green-700">
                    ✓ {uploadedFile.name}
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="mt-3 flex justify-end">
              <button
                onClick={handleSave}
                className="px-4 py-1.5 text-xs bg-amber-600 text-white rounded"
              >
                Save & Generate Challan
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}