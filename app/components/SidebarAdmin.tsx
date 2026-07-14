"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  UserCheck,
  ArrowLeftRight,
  ShieldCheck,
  Wrench,
  Trash2,
  CalendarCheck
} from "lucide-react";
import { navGroups } from "./navConfig";

export default function SidebarAdmin({ open = true, onLogout, role = "admin" }: { open?: boolean; onLogout?: () => void; role?: "admin" | "warehouse" | "auditor" }) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [activeDomain, setActiveDomain] = useState<string>("medical");

  useEffect(() => {
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
    const isSuper = email.toLowerCase() === "ivtex.admin.state@gmail.com" || email.toLowerCase() === "trishita.c@ivtexsolutions.com" || email.toLowerCase() === "sunil@ivtexsolutions.com";
    setIsSuperAdmin(isSuper);

    // Fetch active domain context dynamically
    const base = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api";
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    fetch(`${base}/settings/dataset-context`, {
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.domain) {
          setActiveDomain(data.domain);
        }
      })
      .catch((err) => console.error("Failed to load dataset context in sidebar", err));
  }, []);

  const toggle = (label: string) => {
    setOpenGroups((prev) => {
      const current = prev[label];
      const nextState: Record<string, boolean> = {};
      Object.keys(prev).forEach((key) => {
        nextState[key] = false;
      });
      nextState[label] = current === undefined ? true : !current;
      return nextState;
    });
  };

  const filteredGroups = useMemo(() => {
    let groups = navGroups.map((g) => ({ ...g, items: [...g.items] }));

    if (!isSuperAdmin) {
      groups = groups.filter((g) => g.label !== "Dataset Configuration");
    }

    if (activeDomain === "osmcl_v2" || activeDomain === "police" || activeDomain === "corporate") {
      const osmclGroups: typeof groups = [];

      // 0. Dashboard
      const overviewGroup = groups.find((g) => g.label === "Dashboard");
      if (overviewGroup) {
        osmclGroups.push(overviewGroup);
      }

      // 1. Asset Registry
      const assetGroup = groups.find((g) => g.label === "Asset Management");
      if (assetGroup) {
        osmclGroups.push({
          ...assetGroup,
          label: "Asset Registry",
          items: [
            { label: "Asset List", href: "/admin/asset-list" },
            { label: "Scan Asset", href: "/admin/scan-asset" },
            { label: "Asset Tracking", href: "/admin/asset-tracking" },
            { label: "Asset Movement History", href: "/admin/movement-history" },
            { label: "Update History", href: "/admin/update-history" },
            { label: "Asset Mapping", href: "/admin/asset-mapping" },
          ],
        });
      }

      // 1.5 Procurement (Moved here after Asset Registry)
      const procurementGroup = groups.find((g) => g.label === "Procurement");
      if (procurementGroup) {
        osmclGroups.push(procurementGroup);
      }

      // 2. Asset Allocation
      osmclGroups.push({
        label: "Asset Allocation",
        icon: UserCheck,
        items: [
          { label: "Assign Asset", href: "/admin/allocation/assign" },
          { label: "Employee-wise Allocation", href: "/admin/allocation/employee-wise" },
          { label: "Department-wise Allocation", href: "/admin/allocation/department-wise" },
          { label: "Location-wise Allocation", href: "/admin/allocation/location-wise" },
          { label: "Return Asset", href: "/admin/allocation/return" },
        ],
      });

      // 3. Asset Transfer
      osmclGroups.push({
        label: "Asset Transfer",
        icon: ArrowLeftRight,
        items: [
          { label: "Inter-Department Transfer", href: "/admin/transfer/inter-department" },
          { label: "Inter-Office Transfer", href: "/admin/transfer/inter-office" },
          { label: "Transfer Requests", href: "/admin/transfer/requests" },
          { label: "Asset Movement History", href: "/admin/movement-history" },
        ],
      });

      // 4. Physical Verification
      osmclGroups.push({
        label: "Physical Verification",
        icon: ShieldCheck,
        items: [
          { label: "Asset Verification", href: "/admin/verification/verify" },
          { label: "Missing Assets", href: "/admin/verification/missing" },
          { label: "Verification Reports", href: "/admin/verification/reports" },
        ],
      });

      // 5. Warranty & AMC
      osmclGroups.push({
        label: "Warranty & AMC",
        icon: CalendarCheck,
        items: [
          { label: "Warranty Details", href: "/admin/maintenance/warranty-alerts" },
          { label: "AMC Details", href: "/admin/maintenance/amc-list" },
          { label: "Service Contracts", href: "/admin/maintenance/service-contracts" },
        ],
      });

      // 6. Maintenance
      osmclGroups.push({
        label: "Maintenance",
        icon: Wrench,
        items: [
          { label: "Preventive Maintenance", href: "/admin/maintenance/preventive" },
          { label: "Corrective Maintenance", href: "/admin/maintenance/corrective" },
          { label: "Asset Incident Log", href: "/admin/maintenance/incident-logs" },
          { label: "Vendor Service History", href: "/admin/maintenance/vendor-history" },
        ],
      });

      // 7. Condemnation & Disposal
      osmclGroups.push({
        label: "Condemnation & Disposal",
        icon: Trash2,
        items: [
          { label: "Raise Condemnation", href: "/admin/disposal/raise" },
          { label: "Condemned Queue", href: "/admin/disposal/queue" },
          { label: "Approved/Disposed Queue", href: "/admin/disposal/history" },
        ],
      });

      // 7.4 Inventory Management (Only for police and corporate domains, keep osmcl_v2 as is)
      if (activeDomain === "police" || activeDomain === "corporate") {
        const inventoryGroup = groups.find((g) => g.label === "Inventory Management");
        if (inventoryGroup) {
          osmclGroups.push(inventoryGroup);
        }
      }



      // 7.6 Meetings
      const meetingsGroup = groups.find((g) => g.label === "Meetings");
      if (meetingsGroup) {
        osmclGroups.push(meetingsGroup);
      }

      // 8. AI Analytics
      const aiGroup = groups.find((g) => g.label === "AI Analytics");
      if (aiGroup) {
        osmclGroups.push({
          ...aiGroup,
          items: aiGroup.items.filter((item) => item.label !== "Demand Forecast"),
        });
      }

      // 9. Audit & Reports
      const auditGroup = groups.find((g) => g.label === "Audit & Reports");
      if (auditGroup) {
        osmclGroups.push({
          ...auditGroup,
          items: auditGroup.items.map((item) => {
            if (item.label === "Audit Log") {
              return { ...item, label: "Asset Register Report" };
            }
            return item;
          }),
        });
      }



      // 11. Settings (User Management)
      const userGroup = groups.find((g) => g.label === "User Management");
      if (userGroup) osmclGroups.push(userGroup);

      // 11. Settings (Dataset Configuration)
      const configGroup = groups.find((g) => g.label === "Dataset Configuration");
      if (configGroup && isSuperAdmin) osmclGroups.push(configGroup);

      return osmclGroups;
    }

    if (role === "warehouse") {
      return groups
        .filter((g) => !["AI Analytics", "Maintenance", "Audit & Reports", "User Management"].includes(g.label))
        .map((g) => {
          if (g.label === "Asset Management") {
            g.items = g.items.filter((item) => item.href === "/admin/asset-list" || item.href === "/admin/scan-asset");
          }
          if (g.label === "Inventory") {
            g.items = g.items.filter((item) => item.href !== "/admin/purchase-orders");
          }
          return g;
        })
        .filter((g) => (g.items.length > 0 || g.href) && g.label !== "Profile Settings");
    }

    if (role === "auditor") {
      const auditorGroups: typeof groups = [];

      // 0. Dashboard
      const overviewGroup = groups.find((g) => g.label === "Dashboard");
      if (overviewGroup) auditorGroups.push(overviewGroup);

      // 1. Asset Management (Challan, Movement, Asset List)
      const assetGroup = groups.find((g) => g.label === "Asset Management");
      if (assetGroup) {
        const ag = { ...assetGroup, items: [...assetGroup.items] };
        ag.items = ag.items.filter((item) =>
          ["/admin/asset-list", "/admin/challan-history", "/admin/movement-history"].includes(item.href)
        );
        auditorGroups.push(ag);
      }

      // 2. Inventory (Warehouse, Receipts, Alerts, POs)
      const invGroup = groups.find((g) => g.label === "Inventory");
      if (invGroup) {
        const ig = { ...invGroup, items: [...invGroup.items] };
        ig.items = ig.items.filter((item) =>
          [
            "/admin/inventory/warehouse-inventory",
            "/admin/inventory/inventory-receipts",
            "/admin/inventory/low-stock-alerts",
            "/admin/inventory/expiry-alerts",
            "/admin/inventory/overstock-alerts",
            "/admin/inventory/purchase-orders",
          ].includes(item.href)
        );
        auditorGroups.push(ig);
      }

      // 3. Maintenance (AMC, Incidents)
      const maintGroup = groups.find((g) => g.label === "Maintenance");
      if (maintGroup) {
        auditorGroups.push(maintGroup); // Assuming it contains AMC List and Incident Logs
      }

      // 4. AI Assistant
      const aiGroup = groups.find((g) => g.label === "AI Assistant");
      if (aiGroup) auditorGroups.push(aiGroup);

      // 5. Audit & Reports (Audit Log, Depreciation)
      const auditGroup = groups.find((g) => g.label === "Audit & Reports");
      if (auditGroup) {
        auditorGroups.push(auditGroup);
      }

      // 6. Profile - REMOVED

      return auditorGroups;
    }


    // admin default
    return groups.map((g) => {
      if (g.label === "Inventory") {
        return {
          ...g,
          items: g.items.filter((item) => item.label !== "Stock Dashboard"),
        };
      }
      return g;
    }).filter(g => g.label !== "Profile Settings");
  }, [role, isSuperAdmin, activeDomain]);

  useEffect(() => {
    if (Object.keys(openGroups).length > 0) return;
    const match = filteredGroups.find((group) => group.items?.some((item) => item.href === pathname));
    if (!match) return;
    setOpenGroups({ [match.label]: true });
  }, [filteredGroups, openGroups, pathname]);

  return (
    <aside
      className={`fixed left-0 top-[132px] z-30 flex h-[calc(100vh-132px)] w-64 flex-col bg-[#00133c] px-3 py-6 shadow-xl transition-transform duration-200 md:top-[72px] md:h-[calc(100vh-72px)] ${open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
    >
      <nav className="mt-2 flex-1 space-y-2 pr-2 text-sm overflow-y-auto max-h-[calc(100vh-140px)] sidebar-scrollbar">

        {filteredGroups
          .map((group) => {
            const Icon = group.icon;
            const isLinkGroup = !!group.href;
            const groupOpen = openGroups[group.label] ?? false;
            const isActiveGroup =
              isLinkGroup &&
              typeof group.href === "string" &&
              (pathname === group.href ||
                (group.href !== "/" && pathname.startsWith(group.href)));

            const items =
              role === "warehouse"
                ? group.items.filter((item) => {
                  if (["/admin/movement-history"].includes(item.href)) return false;
                  if (["/admin/purchase-orders"].includes(item.href)) return false;
                  if (["/admin/settings/user-management"].includes(item.href)) return false;
                  if (["/admin/settings/profile-settings"].includes(item.href)) return false; // Filter Profile Settings
                  return true;
                })
                : group.items.filter(item => item.href !== "/admin/settings/profile-settings"); // Filter Profile Settings for others

            const label = group.label;
            const displayItems = items;

            return (
              <div key={group.label} className="rounded-xl">
                {isLinkGroup ? (
                  <Link
                    href={group.href as string}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors
  ${isActiveGroup
                        ? "bg-[#FF9933] text-[#00133c] shadow-sm"
                        : "text-slate-100 hover:bg-white/10"
                      }`}
                    suppressHydrationWarning
                  >
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      {Icon && <Icon className="h-4 w-4" />}
                      {label}
                    </span>

                  </Link>
                ) : (
                  <>
                    <button
                      onClick={() => toggle(group.label)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10 ${groupOpen ? "bg-white/10" : ""
                        }`}
                      suppressHydrationWarning
                    >
                      <span className="flex items-center gap-2">
                        {Icon && <Icon className="h-4 w-4" />}
                        {label}
                      </span>
                      <ChevronDown className={`h-4 w-4 transition ${groupOpen ? "rotate-180" : ""}`} />
                    </button>
                    {groupOpen && displayItems.length > 0 && (
                      <div className="mt-1 space-y-1 pl-5">
                        {displayItems.map((item) => {
                          const active = pathname === item.href;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              className={`flex items-center justify-between rounded-lg px-2 py-2 text-sm text-slate-200 hover:bg-white/10 ${active ? "bg-[#FF9933] text-[#00133c] font-semibold shadow-sm" : ""
                                }`}
                              suppressHydrationWarning
                            >
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
      </nav>
      {/* Logout removed */}
    </aside>
  );
}
