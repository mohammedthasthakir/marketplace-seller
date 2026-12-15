import {
  type BrandRecord,
  type BranchRecord,
  type BusinessLineRef,
  type CategoryRecord,
  DEMO_META,
  type FinancialHoldRecord,
  type GstRegistrationRecord,
  type InventoryAdjustmentRequest,
  type InventoryRecord,
  type NotificationCategory,
  type NotificationChannel,
  type NotificationPreferenceRecord,
  type NotificationRecord,
  type OfferRecord,
  type OfferStatus,
  type OnboardingDraftState,
  type OrderRecord,
  type OrderStatus,
  padId,
  type PayoutProfileRecord,
  type ProductRecord,
  type ReturnRecord,
  type ReturnStatus,
  type ReviewRecord,
  type SellerProfileRecord,
  type SellerSessionRecord,
  type SettlementRecord,
  type SettlementStatus,
  type ShipmentRecord,
  type ShipmentStatus,
  type StaffMemberRecord,
  type StockMovement,
  type SupportConversationRecord,
  type SupportStatus,
  WEEK_DAYS,
} from "../factories";

const BASE_MS = Date.UTC(2026, 3, 15, 9, 0, 0);
const daysAgo = (days: number, hours = 0) => new Date(BASE_MS - (days * 24 + hours) * 3_600_000).toISOString();
const daysAhead = (days: number) => new Date(BASE_MS + days * 86_400_000).toISOString();

export const SEED_BUSINESS_LINES: BusinessLineRef[] = [
  { id: "bl-001", code: "PASSENGER_CAR_PARTS", name: "Passenger Car Parts", description: "OEM & aftermarket spares for hatchbacks, sedans, and SUVs" },
  { id: "bl-002", code: "TWO_WHEELER_PARTS", name: "Two-Wheeler Spares", description: "Commuter motorcycle and scooter service components" },
  { id: "bl-003", code: "COMMERCIAL_VEHICLE_PARTS", name: "Commercial & Fleet Parts", description: "LCV/HCV braking, suspension, and driveline spares" },
  { id: "bl-004", code: "LUBRICANTS_CONSUMABLES", name: "Fluids, Oils & Batteries", description: "Engine oils, coolants, brake fluids, and AGM batteries" },
];

const CATEGORY_DEFS: [string, string, string][] = [
  ["BRAKE_SYS", "Brake Pads, Discs & Shoes", "PASSENGER_CAR_PARTS"],
  ["FILTERS", "Oil, Air & Cabin Filters", "PASSENGER_CAR_PARTS"],
  ["IGNITION", "Spark & Glow Plugs", "PASSENGER_CAR_PARTS"],
  ["SUSPENSION", "Shock Absorbers & Struts", "PASSENGER_CAR_PARTS"],
  ["CLUTCH", "Clutch Kits & Flywheels", "PASSENGER_CAR_PARTS"],
  ["COOLING", "Radiators, Pumps & Thermostats", "PASSENGER_CAR_PARTS"],
  ["ELECTRICAL", "Alternators & Starter Motors", "COMMERCIAL_VEHICLE_PARTS"],
  ["LIGHTING", "Headlamps & LED Assemblies", "PASSENGER_CAR_PARTS"],
  ["WIPERS", "Wiper Blades & Washer Motors", "PASSENGER_CAR_PARTS"],
  ["BEARINGS", "Wheel Bearings & Hub Units", "COMMERCIAL_VEHICLE_PARTS"],
  ["FUEL_SYS", "Fuel Pumps & Injectors", "PASSENGER_CAR_PARTS"],
  ["EXHAUST_SENS", "O2, ABS & Crank Sensors", "PASSENGER_CAR_PARTS"],
  ["STEERING", "Tie Rods, Racks & Linkages", "COMMERCIAL_VEHICLE_PARTS"],
  ["FLUIDS_BATT", "Synthetic Oils, Fluids & Batteries", "LUBRICANTS_CONSUMABLES"],
  ["TWO_WHEELER", "Chain Sprockets & Scooter Variators", "TWO_WHEELER_PARTS"],
];

const BRAND_NAMES: [string, string][] = [
  ["Bosch", "India / Germany"], ["MANN-FILTER", "Germany"], ["NGK Niterra", "Japan"], ["Gabriel India", "India"],
  ["Valeo", "France"], ["Lumax", "India"], ["Uno Minda", "India"], ["TVS Girling", "India"],
  ["Rane Madras", "India"], ["Schaeffler LuK", "Germany"], ["SKF India", "Sweden / India"], ["Mahle", "Germany"],
  ["Denso", "Japan"], ["Monroe", "USA"], ["Exide", "India"], ["Motherson", "India"],
  ["Brembo", "Italy"], ["Purolator", "India"], ["Subros", "India"], ["ZF Wabco", "Germany / India"],
];

const PART_TITLES = [
  "Front Ceramic Brake Pad Set", "Spin-On Engine Oil Filter", "Laser Iridium Spark Plug", "Twin-Tube Rear Shock Absorber",
  "Clutch Plate & Cover Assembly", "Aluminium Brazed Radiator Core", "12V 90A Smart Alternator", "Projector Headlamp Assembly LH",
  "Frameless Silicone Wiper Pair", "Sealed Front Wheel Hub Bearing", "In-Tank Electric Fuel Pump Module", "Wideband Upstream Oxygen Sensor",
  "Outer Tie Rod End Ball Joint", "5W-30 Fully Synthetic Engine Oil 4L", "Heavy-Duty O-Ring Chain Sprocket Kit", "Vented Front Brake Rotor Pair",
  "Activated Carbon Cabin Air Filter", "Diesel Rapid-Heat Glow Plug", "Front MacPherson Suspension Strut", "Concentric Hydraulic Slave Cylinder",
  "High-Flow Coolant Water Pump", "Gear-Reduction Starter Motor", "LED Rear Combination Tail Lamp RH", "Rear Window Washer Pump Unit",
  "Tapered Rear Axle Roller Bearing", "Common-Rail Diesel Injector Nozzle", "Front Wheel Speed ABS Sensor", "Hydraulic Power Steering Rack",
  "DOT-4 LV Synthetic Brake Fluid 1L", "Scooter Kevlar CVT Drive Belt", "Rear Drum Brake Shoe Set", "Primary Heavy-Duty Air Filter",
  "Direct-Fire Ignition Coil Pack", "Stabilizer Link Sway Bar Kit", "Dual-Mass Flywheel Assembly", "82C Wax-Pellet Thermostat Housing",
  "AGM Maintenance-Free Battery 60Ah", "Halogen Fog Lamp Kit with Harness", "Poly-V Serpentine Alternator Belt", "Cabin AC Evaporator Cooling Coil",
];

const FITMENTS = [
  "Maruti Swift / Baleno 1.2L K-Series (2018–2025)",
  "Hyundai Creta / Seltos 1.5L CRDi & MPi (2020–2025)",
  "Tata Nexon / Altroz 1.2L Revotron (2019–2025)",
  "Mahindra Scorpio-N / XUV700 2.2L mHawk (2021–2025)",
  "Honda Activa 6G / Dio 110 HET (2020–2025)",
  "Ashok Leyland Dost / Tata Ace Gold Diesel Fleet",
  "Toyota Innova Crysta 2.4L GD (2017–2025)",
  "Bajaj Pulsar NS200 / TVS Apache RTR 160 4V",
];

export interface MockDatabaseSeed {
  businessLines: BusinessLineRef[];
  categories: CategoryRecord[];
  brands: BrandRecord[];
  products: ProductRecord[];
  offers: OfferRecord[];
  branches: BranchRecord[];
  inventory: InventoryRecord[];
  movements: StockMovement[];
  adjustmentRequests: InventoryAdjustmentRequest[];
  staff: StaffMemberRecord[];
  orders: OrderRecord[];
  shipments: ShipmentRecord[];
  returns: ReturnRecord[];
  settlements: SettlementRecord[];
  holds: FinancialHoldRecord[];
  payoutProfiles: PayoutProfileRecord[];
  gstRegistrations: GstRegistrationRecord[];
  supportConversations: SupportConversationRecord[];
  notifications: NotificationRecord[];
  notificationPreferences: NotificationPreferenceRecord[];
  reviews: ReviewRecord[];
  sessions: SellerSessionRecord[];
  profile: SellerProfileRecord;
  onboarding: OnboardingDraftState;
}

export function createDeterministicSeed(counts?: {
  products?: number;
  inventory?: number;
  orders?: number;
  shipments?: number;
  notifications?: number;
}): MockDatabaseSeed {
  const productTotal = counts?.products ?? 40;
  const inventoryTotal = counts?.inventory ?? 50;
  const orderTotal = counts?.orders ?? 40;
  const shipmentTotal = counts?.shipments ?? 20;
  const notificationTotal = counts?.notifications ?? 30;

  const categories: CategoryRecord[] = CATEGORY_DEFS.map(([code, name, businessLineCode], idx) => ({
    ...DEMO_META,
    id: padId("cat", idx + 1),
    code,
    name,
    businessLineCode,
  }));

  const brands: BrandRecord[] = BRAND_NAMES.map(([name, country], idx) => ({
    ...DEMO_META,
    id: padId("brd", idx + 1),
    name,
    country,
  }));

  const products: ProductRecord[] = Array.from({ length: productTotal }, (_, idx) => {
    const cat = categories[idx % categories.length];
    const brand = brands[idx % brands.length];
    const basePrice = 380 + ((idx * 290) % 6800);
    const mrp = Math.round(basePrice * 1.18);
    const condition = idx % 11 === 0 ? "REFURBISHED" : idx % 17 === 0 ? "USED" : "NEW";
    const title = PART_TITLES[idx % PART_TITLES.length];
    return {
      ...DEMO_META,
      id: padId("prod", idx + 1),
      name: `${brand.name} ${title}`,
      sku: `PL-${brand.name.slice(0, 3).toUpperCase()}-${String(101 + idx)}`,
      oemPartNumber: `OEM-${260400 + idx * 13}`,
      hsnCode: idx % 4 === 0 ? "87083000" : "87089900",
      gstPercent: idx % 5 === 0 ? 28 : 18,
      categoryId: cat.id,
      brandId: brand.id,
      businessLineCode: cat.businessLineCode,
      condition,
      price: basePrice,
      mrp,
      compatibility: FITMENTS[idx % FITMENTS.length],
      description: `Development catalog record — ${brand.name} ${title.toLowerCase()} engineered for Indian road conditions.`,
      status: idx >= productTotal - 3 ? "DRAFT" : "ACTIVE",
      imageLabel: `${brand.name.slice(0, 2).toUpperCase()}-${idx + 1}`,
      updatedAt: daysAgo(idx % 20),
    };
  });

  const defaultHours = (closedSunday = true) =>
    WEEK_DAYS.map((dayOfWeek) => ({
      dayOfWeek,
      isClosed: closedSunday && dayOfWeek === "SUNDAY",
      opensAt: "09:00",
      closesAt: dayOfWeek === "SATURDAY" ? "18:00" : "19:30",
    }));

  const branches: BranchRecord[] = [
    {
      ...DEMO_META,
      id: "br-001",
      branchCode: "MAA-ANNA-01",
      name: "Chennai Anna Salai Main Counter",
      status: "ACTIVE",
      isPrimary: true,
      acceptsOrders: true,
      phone: "9840123401",
      email: "annasalai.demo@sundaramauto.example",
      addressLine1: "142 Mount Road, Thousand Lights",
      locality: "Anna Salai",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600006",
      countryCode: "IN",
      latitude: 13.0569,
      longitude: 80.2571,
      deliveryRadiusM: 25000,
      defaultPackageWeightKg: 1.8,
      defaultPackageLengthCm: 28,
      defaultPackageBreadthCm: 20,
      defaultPackageHeightCm: 14,
      businessLineCodes: ["PASSENGER_CAR_PARTS", "TWO_WHEELER_PARTS", "LUBRICANTS_CONSUMABLES"],
      operatingHours: defaultHours(true),
      holidays: [
        { id: "hol-001", holidayDate: "2026-05-01", reason: "May Day (Demo Holiday)", isClosed: true },
        { id: "hol-002", holidayDate: "2026-08-15", reason: "Independence Day Half-Day", isClosed: false, opensAt: "09:30", closesAt: "13:30" },
      ],
    },
    {
      ...DEMO_META,
      id: "br-002",
      branchCode: "MAA-AMB-02",
      name: "Ambattur Industrial Estate Hub",
      status: "ACTIVE",
      isPrimary: false,
      acceptsOrders: true,
      phone: "9840123402",
      email: "ambattur.demo@sundaramauto.example",
      addressLine1: "Plot 48, SIDCO North Phase",
      locality: "Ambattur",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600098",
      countryCode: "IN",
      latitude: 13.1143,
      longitude: 80.1548,
      deliveryRadiusM: 40000,
      defaultPackageWeightKg: 4.5,
      defaultPackageLengthCm: 42,
      defaultPackageBreadthCm: 30,
      defaultPackageHeightCm: 24,
      businessLineCodes: ["PASSENGER_CAR_PARTS", "COMMERCIAL_VEHICLE_PARTS", "LUBRICANTS_CONSUMABLES"],
      operatingHours: defaultHours(false),
      holidays: [{ id: "hol-003", holidayDate: "2026-10-02", reason: "Gandhi Jayanti", isClosed: true }],
    },
    {
      ...DEMO_META,
      id: "br-003",
      branchCode: "CJB-PLM-03",
      name: "Coimbatore Peelamedu Warehouse",
      status: "INACTIVE",
      isPrimary: false,
      acceptsOrders: false,
      phone: "9842223403",
      email: "coimbatore.demo@sundaramauto.example",
      addressLine1: "88 Avinashi Road, Peelamedu",
      locality: "Peelamedu",
      city: "Coimbatore",
      state: "Tamil Nadu",
      postalCode: "641004",
      countryCode: "IN",
      latitude: 11.0283,
      longitude: 77.0028,
      deliveryRadiusM: 30000,
      defaultPackageWeightKg: 2.5,
      defaultPackageLengthCm: 32,
      defaultPackageBreadthCm: 24,
      defaultPackageHeightCm: 18,
      businessLineCodes: ["PASSENGER_CAR_PARTS", "COMMERCIAL_VEHICLE_PARTS"],
      operatingHours: defaultHours(true),
      holidays: [],
    },
    {
      ...DEMO_META,
      id: "br-004",
      branchCode: "IXM-RNG-04",
      name: "Madurai Ring Road Dispatch",
      status: "DRAFT",
      isPrimary: false,
      acceptsOrders: false,
      phone: "9843323404",
      email: "madurai.demo@sundaramauto.example",
      addressLine1: "21 Kappalur Bypass Junction",
      locality: "Thirumangalam Road",
      city: "Madurai",
      state: "Tamil Nadu",
      postalCode: "625008",
      countryCode: "IN",
      latitude: 9.8911,
      longitude: 78.0732,
      deliveryRadiusM: 20000,
      defaultPackageWeightKg: 2.0,
      defaultPackageLengthCm: 30,
      defaultPackageBreadthCm: 22,
      defaultPackageHeightCm: 16,
      businessLineCodes: ["TWO_WHEELER_PARTS"],
      operatingHours: defaultHours(true),
      holidays: [],
    },
  ];

  const offerStatuses: OfferStatus[] = [
    "ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE",
    "DRAFT", "DRAFT", "PENDING_REVIEW", "PENDING_REVIEW", "PAUSED", "REJECTED", "ARCHIVED",
  ];
  const offers: OfferRecord[] = offerStatuses.map((status, idx) => {
    const prod = products[idx];
    const discountPercent = 5 + (idx % 4) * 5;
    const price = Math.round(prod.mrp * (1 - discountPercent / 100));
    return {
      ...DEMO_META,
      id: padId("off", idx + 1),
      productId: prod.id,
      branchIds: idx % 2 === 0 ? ["br-001", "br-002"] : ["br-001"],
      sellerSku: `${prod.sku}-OFF`,
      titleOverride: `${prod.name} (Workshop Pack)`,
      condition: prod.condition,
      price,
      compareAtPrice: prod.mrp,
      discountPercent,
      currency: "INR",
      status,
      startDate: "2026-04-01",
      endDate: "2026-06-30",
      returnWindowDays: 10,
      replacementWindowDays: 15,
      warrantyMonths: 6,
      notes: status === "REJECTED" ? "Demo moderation note: verify OEM cross-reference." : "Simulated promotional offer.",
      updatedAt: daysAgo(idx),
    };
  });

  const inventory: InventoryRecord[] = Array.from({ length: inventoryTotal }, (_, idx) => {
    const prod = products[idx % products.length];
    const branch = branches[idx % 3];
    // Guarantee out-of-stock (indices 2, 9, 17, 25, 33, 41) and low-stock (indices 1, 5, 11, 15, 21, 27, 35, 44)
    const isOut = [2, 9, 17, 25, 33, 41].includes(idx % 50);
    const isLow = !isOut && [1, 5, 11, 15, 21, 27, 35, 44].includes(idx % 50);
    const reserved = isOut ? 2 : idx % 4 === 0 ? 3 : 0;
    const available = isOut ? 0 : isLow ? (idx % 3) + 1 : 12 + ((idx * 5) % 42);
    const onHand = available + reserved;
    return {
      ...DEMO_META,
      id: padId("inv", idx + 1),
      branchId: branch.id,
      productId: prod.id,
      offerId: idx < offers.length ? offers[idx].id : undefined,
      quantityOnHand: onHand,
      quantityReserved: reserved,
      lowStockThreshold: 5,
      priceOverride: idx % 7 === 0 ? prod.price - 25 : null,
      compareAtPriceOverride: idx % 7 === 0 ? prod.mrp : null,
      sellerConfirmationRequired: idx % 9 === 0,
      updatedAt: daysAgo(idx % 12),
    };
  });

  const movements: StockMovement[] = inventory.slice(0, 18).map((inv, idx) => ({
    id: padId("mov", idx + 1),
    inventoryId: inv.id,
    branchId: inv.branchId,
    movementType: idx % 3 === 0 ? "STOCK_RECEIVED" : "OPENING_STOCK",
    quantityChange: inv.quantityOnHand,
    quantityAfter: inv.quantityOnHand,
    reason: idx % 3 === 0 ? "Demo supplier inward challan" : "Seeded opening demo balance",
    createdAt: daysAgo(idx % 14, 3),
  }));

  const adjustmentRequests: InventoryAdjustmentRequest[] = [
    { ...DEMO_META, id: "adj-001", inventoryId: "inv-001", branchId: "br-001", quantityChange: -2, reason: "Damaged outer carton during rack audit (demo)", status: "PENDING", createdAt: daysAgo(1) },
    { ...DEMO_META, id: "adj-002", inventoryId: "inv-005", branchId: "br-002", quantityChange: 10, reason: "Unrecorded counter transfer reconciliation (demo)", status: "PENDING", createdAt: daysAgo(2) },
    { ...DEMO_META, id: "adj-003", inventoryId: "inv-008", branchId: "br-002", quantityChange: -1, reason: "Display sample write-off", status: "APPROVED", createdAt: daysAgo(6) },
    { ...DEMO_META, id: "adj-004", inventoryId: "inv-012", branchId: "br-003", quantityChange: -4, reason: "Duplicate bin count entry", status: "REJECTED", createdAt: daysAgo(9) },
  ];

  const WORKSHOPS = [
    ["Karthik Subramanian", "Sri Murugan Auto Care", "Anna Nagar, Chennai", "Chennai", "600040"],
    ["Senthil Nathan", "Kovai Precision Garage", "Guindy Industrial Estate", "Chennai", "600032"],
    ["Meenakshi Sundaram", "Velavan Multi-Brand Service", "Velachery Main Rd", "Chennai", "600042"],
    ["Arunachalam R", "Highway Fleet Maintenance", "Poonamallee High Rd", "Chennai", "600056"],
    ["Prakash Rajasekaran", "Apex Car Diagnostics", "Porur Trunk Rd", "Chennai", "600116"],
    ["Deepa Krishnan", "Metro Two-Wheeler Point", "T. Nagar", "Chennai", "600017"],
  ] as const;

  const ORDER_STATUS_CYCLE: OrderStatus[] = [
    "PENDING_SELLER_ACCEPTANCE", "PENDING_SELLER_ACCEPTANCE", "ACCEPTED", "PROCESSING", "PACKED",
    "READY_FOR_PICKUP", "SHIPPED", "DELIVERED", "COMPLETED", "REJECTED",
    "PENDING_SELLER_ACCEPTANCE", "ACCEPTED", "PROCESSING", "READY_FOR_PICKUP", "SHIPPED",
    "DELIVERED", "COMPLETED", "PACKED", "CANCELLED", "READY_FOR_PICKUP",
  ];

  const orders: OrderRecord[] = Array.from({ length: orderTotal }, (_, idx) => {
    const status = ORDER_STATUS_CYCLE[idx % ORDER_STATUS_CYCLE.length];
    const buyer = WORKSHOPS[idx % WORKSHOPS.length];
    const branchId = idx % 3 === 1 ? "br-002" : "br-001";
    const p1 = products[(idx * 2) % products.length];
    const p2 = products[(idx * 2 + 3) % products.length];
    const q1 = (idx % 3) + 1;
    const q2 = (idx % 2) + 1;
    const packedDone = ["PACKED", "READY_FOR_PICKUP", "SHIPPED", "DELIVERED", "COMPLETED"].includes(status);
    const items = [
      {
        id: `${padId("ord", idx + 1)}-item-1`,
        productId: p1.id,
        productName: p1.name,
        sellerSku: p1.sku,
        condition: p1.condition,
        orderedQuantity: q1,
        acceptedQuantity: status === "REJECTED" ? 0 : q1,
        fulfilledQuantity: packedDone ? q1 : 0,
        unitPrice: p1.price,
        taxAmount: Math.round(p1.price * q1 * 0.18),
        lineTotal: Math.round(p1.price * q1 * 1.18),
      },
      {
        id: `${padId("ord", idx + 1)}-item-2`,
        productId: p2.id,
        productName: p2.name,
        sellerSku: p2.sku,
        condition: p2.condition,
        orderedQuantity: q2,
        acceptedQuantity: status === "REJECTED" ? 0 : q2,
        fulfilledQuantity: packedDone ? q2 : 0,
        unitPrice: p2.price,
        taxAmount: Math.round(p2.price * q2 * 0.18),
        lineTotal: Math.round(p2.price * q2 * 1.18),
      },
    ];
    const subtotal = p1.price * q1 + p2.price * q2;
    const taxTotal = items[0].taxAmount + items[1].taxAmount;
    const deliveryFee = subtotal > 4000 ? 0 : 120;
    const discountTotal = idx % 4 === 0 ? 150 : 0;
    const grandTotal = subtotal + taxTotal + deliveryFee - discountTotal;
    const createdAt = daysAgo(idx % 35, idx % 10);
    return {
      ...DEMO_META,
      id: padId("ord", idx + 1),
      orderNumber: `PL-2026-${10401 + idx}`,
      branchId,
      customerName: buyer[0],
      customerWorkshop: buyer[1],
      customerPhoneMasked: `+91 98XXX XX${210 + (idx % 70)}`,
      deliveryAddress: buyer[2],
      deliveryCity: buyer[3],
      deliveryPostalCode: buyer[4],
      status,
      paymentStatus: status === "REJECTED" || status === "CANCELLED" ? "REFUND_INITIATED" : "PAID",
      currency: "INR",
      subtotal,
      discountTotal,
      taxTotal,
      deliveryFee,
      grandTotal,
      rejectionReason: status === "REJECTED" ? "Bin discrepancy reported during pre-dispatch verification (demo)" : undefined,
      items,
      changeRequests: idx === 2 ? [{
        id: "chg-001",
        reason: "Customer workshop requested 1 unit instead of 2 on secondary filter (simulated)",
        status: "PENDING_CUSTOMER_CONFIRMATION",
        proposedItems: [{ orderItemId: items[1].id, proposedQuantity: 1 }],
        createdAt: daysAgo(1),
      }] : [],
      timeline: [
        { id: `tl-${idx}-1`, status: "PENDING_SELLER_ACCEPTANCE", actor: "Marketplace Demo", note: "Simulated paid order placed", at: createdAt },
        ...(status !== "PENDING_SELLER_ACCEPTANCE"
          ? [{ id: `tl-${idx}-2`, status, actor: "Seller Demo", note: `Transitioned to ${status.replaceAll("_", " ")}`, at: daysAgo(Math.max(0, (idx % 35) - 1)) }]
          : []),
      ],
      createdAt,
    };
  });

  const eligibleShipmentOrders = orders.filter((o) =>
    ["READY_FOR_PICKUP", "SHIPPED", "DELIVERED", "COMPLETED"].includes(o.status)
  );
  const shipmentStatuses: ShipmentStatus[] = [
    "PENDING", "BOOKING_REQUESTED", "BOOKING_FAILED", "PICKED_UP", "IN_TRANSIT",
    "DELIVERED", "BOOKING_REQUESTED", "BOOKING_FAILED", "IN_TRANSIT", "DELIVERED",
  ];
  const shipments: ShipmentRecord[] = Array.from({ length: shipmentTotal }, (_, idx) => {
    const ord = eligibleShipmentOrders[idx % eligibleShipmentOrders.length] ?? orders[idx % orders.length];
    const status = shipmentStatuses[idx % shipmentStatuses.length];
    return {
      ...DEMO_META,
      id: padId("shp", idx + 1),
      shipmentNumber: `SHP-DEMO-${5001 + idx}`,
      orderId: ord.id,
      orderNumber: ord.orderNumber,
      branchId: ord.branchId,
      status,
      simulatedCarrier: idx % 2 === 0 ? "Partlane Express (Simulated)" : "Delhivery Surface (Simulated)",
      trackingNumber: `SIM-TRK-${880100 + idx}`,
      weightKg: Number((1.4 + (idx % 5) * 0.7).toFixed(2)),
      lengthCm: 30 + (idx % 4) * 4,
      breadthCm: 22 + (idx % 3) * 3,
      heightCm: 14 + (idx % 3) * 2,
      items: ord.items.map((it) => ({ orderItemId: it.id, productName: it.productName, quantity: Math.max(1, it.fulfilledQuantity || it.orderedQuantity) })),
      estimatedPickupAt: daysAhead(1),
      estimatedDeliveryAt: daysAhead(3),
      failureReason: status === "BOOKING_FAILED" ? "Simulated carrier slot timeout — retry dispatch request to re-queue." : undefined,
      timeline: [
        { id: `stl-${idx}-1`, status: "PENDING", actor: "Seller Demo", note: "Simulated package created", at: ord.createdAt },
        ...(status !== "PENDING"
          ? [{ id: `stl-${idx}-2`, status, actor: "Simulated Logistics", note: status === "BOOKING_FAILED" ? "Simulated carrier booking error" : `Simulated status: ${status}`, at: daysAgo(idx % 6) }]
          : []),
      ],
      createdAt: ord.createdAt,
    };
  });

  const returnStatuses: ReturnStatus[] = [
    "REQUESTED", "REQUESTED", "REQUESTED", "REQUESTED",
    "APPROVED", "APPROVED", "APPROVED",
    "INSPECTED", "INSPECTED", "NO_REFUND_REQUIRED", "REJECTED", "REJECTED",
  ];
  const returns: ReturnRecord[] = returnStatuses.map((status, idx) => {
    const ord = orders[idx % orders.length];
    const line = ord.items[0];
    const approvedQty = status === "REQUESTED" || status === "REJECTED" ? null : line.orderedQuantity;
    const inspected = status === "INSPECTED" || status === "NO_REFUND_REQUIRED";
    return {
      ...DEMO_META,
      id: padId("ret", idx + 1),
      returnNumber: `RET-2026-${301 + idx}`,
      orderId: ord.id,
      orderNumber: ord.orderNumber,
      branchId: ord.branchId,
      customerName: ord.customerName,
      reason: idx % 2 === 0 ? "Ordered wrong variant for vehicle model year" : "Outer seal opened prior to workshop inspection",
      decisionReason: status === "REJECTED" ? "Electrical part installed and tested beyond return terms (demo)" : undefined,
      status,
      simulatedRefundStatus:
        status === "INSPECTED" ? "SIMULATED_PROCESSED"
        : status === "APPROVED" ? "SIMULATED_PENDING"
        : status === "NO_REFUND_REQUIRED" || status === "REJECTED" ? "NOT_APPLICABLE"
        : "NOT_INITIATED",
      estimatedRefundAmount: line.lineTotal,
      items: [{
        id: `${padId("ret", idx + 1)}-ri-1`,
        orderItemId: line.id,
        productName: line.productName,
        sellerSku: line.sellerSku,
        requestedQuantity: line.orderedQuantity,
        approvedQuantity: approvedQty,
        receivedQuantity: inspected ? line.orderedQuantity : null,
        refundableQuantity: status === "INSPECTED" ? line.orderedQuantity : status === "NO_REFUND_REQUIRED" ? 0 : null,
        restockableQuantity: inspected ? Math.max(0, line.orderedQuantity - 1) : null,
        inspectionNote: inspected ? "Bench-checked at Anna Salai return desk (simulated)" : undefined,
      }],
      timeline: [
        { id: `rtl-${idx}-1`, status: "REQUESTED", actor: ord.customerWorkshop, note: "Customer submitted return request (demo)", at: daysAgo(idx + 2) },
        ...(status !== "REQUESTED"
          ? [{ id: `rtl-${idx}-2`, status, actor: "Seller Demo", note: `Return ${status.toLowerCase().replaceAll("_", " ")}`, at: daysAgo(idx + 1) }]
          : []),
      ],
      createdAt: daysAgo(idx + 2),
    };
  });

  const staff: StaffMemberRecord[] = [
    { ...DEMO_META, id: "stf-001", name: "Raghavan Sundaram", email: "owner.demo@sundaramauto.example", phone: "9840100001", roleCode: "OWNER", status: "ACTIVE", branchIds: ["br-001", "br-002", "br-003", "br-004"], invitedAt: daysAgo(120), joinedAt: daysAgo(120) },
    { ...DEMO_META, id: "stf-002", name: "Vigneshwaran K", email: "vignesh.counter@sundaramauto.example", phone: "9840100002", roleCode: "SELLER_STAFF", status: "ACTIVE", branchIds: ["br-001"], invitedAt: daysAgo(90), joinedAt: daysAgo(89) },
    { ...DEMO_META, id: "stf-003", name: "Priya Darshini", email: "priya.dispatch@sundaramauto.example", phone: "9840100003", roleCode: "SELLER_STAFF", status: "ACTIVE", branchIds: ["br-001", "br-002"], invitedAt: daysAgo(75), joinedAt: daysAgo(74) },
    { ...DEMO_META, id: "stf-004", name: "Murugesan S", email: "murugesan.stores@sundaramauto.example", phone: "9840100004", roleCode: "SELLER_STAFF", status: "ACTIVE", branchIds: ["br-002"], invitedAt: daysAgo(60), joinedAt: daysAgo(60) },
    { ...DEMO_META, id: "stf-005", name: "Anitha Ramesh", email: "anitha.catalogue@sundaramauto.example", phone: "9840100005", roleCode: "SELLER_STAFF", status: "ACTIVE", branchIds: ["br-001"], invitedAt: daysAgo(45), joinedAt: daysAgo(44) },
    { ...DEMO_META, id: "stf-006", name: "Surya Prakash", email: "surya.packing@sundaramauto.example", phone: "9840100006", roleCode: "SELLER_STAFF", status: "INVITED", branchIds: ["br-002"], invitedAt: daysAgo(3), joinedAt: null },
    { ...DEMO_META, id: "stf-007", name: "Balamurugan T", email: "bala.kovai@sundaramauto.example", phone: "9840100007", roleCode: "SELLER_STAFF", status: "INACTIVE", branchIds: ["br-003"], invitedAt: daysAgo(110), joinedAt: daysAgo(108) },
    { ...DEMO_META, id: "stf-008", name: "Harish Kumar", email: "harish.former@sundaramauto.example", phone: "9840100008", roleCode: "SELLER_STAFF", status: "REVOKED", branchIds: [], invitedAt: daysAgo(150), joinedAt: daysAgo(149) },
  ];

  const settlementStatuses: SettlementStatus[] = [
    "PAID", "PAID", "PAID", "PAID", "PAID",
    "PAYOUT_PENDING", "PAYOUT_PENDING", "APPROVED", "APPROVED", "PROCESSING", "PROCESSING", "FAILED",
  ];
  const settlements: SettlementRecord[] = settlementStatuses.map((status, idx) => {
    const gross = 42000 + idx * 7850;
    const commission = Math.round(gross * 0.08);
    const tax = Math.round(commission * 0.18);
    const adjustments = idx % 3 === 0 ? -450 : 0;
    const net = gross - commission - tax + adjustments;
    return {
      ...DEMO_META,
      id: padId("stl", idx + 1),
      settlementNumber: `STL-SIM-2026-${801 + idx}`,
      periodStart: daysAgo((idx + 1) * 7 + 7).slice(0, 10),
      periodEnd: daysAgo((idx + 1) * 7).slice(0, 10),
      status,
      currency: "INR",
      grossAmount: gross,
      commissionAmount: commission,
      taxAmount: tax,
      adjustments,
      netAmount: net,
      payoutReference: status === "PAID" ? `SIM-UTR-90024${idx}` : undefined,
      paidAt: status === "PAID" ? daysAgo((idx + 1) * 7 - 2) : null,
      orderNumbers: orders.slice(idx * 2, idx * 2 + 3).map((o) => o.orderNumber),
      createdAt: daysAgo((idx + 1) * 7),
    };
  });

  const holds: FinancialHoldRecord[] = [
    { ...DEMO_META, id: "hld-001", holdNumber: "HLD-SIM-101", orderId: "ord-001", orderNumber: orders[0].orderNumber, reason: "RETURN_DISPUTE_WINDOW", reasonDetails: "Simulated hold pending workshop return inspection", status: "ACTIVE", currency: "INR", amount: 3420, createdAt: daysAgo(4), expiresAt: daysAhead(10) },
    { ...DEMO_META, id: "hld-002", holdNumber: "HLD-SIM-102", orderId: "ord-004", orderNumber: orders[3].orderNumber, reason: "HIGH_VALUE_DELIVERY_CONFIRMATION", reasonDetails: "Simulated POD verification reserve", status: "ACTIVE", currency: "INR", amount: 5180, createdAt: daysAgo(3), expiresAt: daysAhead(7) },
    { ...DEMO_META, id: "hld-003", holdNumber: "HLD-SIM-103", orderId: "ord-007", orderNumber: orders[6].orderNumber, reason: "DAMAGE_CLAIM_REVIEW", reasonDetails: "Simulated transit claim check", status: "ACTIVE", currency: "INR", amount: 1890, createdAt: daysAgo(2), expiresAt: daysAhead(12) },
    { ...DEMO_META, id: "hld-004", holdNumber: "HLD-SIM-104", orderId: "ord-009", orderNumber: orders[8].orderNumber, reason: "POD_VERIFIED", reasonDetails: "Simulated reserve released to settlement", status: "RELEASED", currency: "INR", amount: 2640, createdAt: daysAgo(15), expiresAt: daysAgo(5) },
    { ...DEMO_META, id: "hld-005", holdNumber: "HLD-SIM-105", orderId: "ord-010", orderNumber: orders[9].orderNumber, reason: "APPROVED_RETURN_DEDUCTION", reasonDetails: "Applied to simulated return credit", status: "CONSUMED", currency: "INR", amount: 1450, createdAt: daysAgo(21), expiresAt: daysAgo(11) },
  ];

  const payoutProfiles: PayoutProfileRecord[] = [
    { ...DEMO_META, id: "pay-001", providerCode: "RAZORPAYX_SIM", beneficiaryReference: "BENE_SIM_SUNDARAM_01", accountHolderName: "Sundaram Auto Agencies Pvt Ltd", maskedAccountNumber: "XXXXXX4821", bankIfsc: "HDFC0000124", isDefault: true, isActive: true, simulatedVerification: "SIMULATED_VERIFIED", createdAt: daysAgo(90) },
    { ...DEMO_META, id: "pay-002", providerCode: "CASHFREE_SIM", beneficiaryReference: "BENE_SIM_SUNDARAM_02", accountHolderName: "Sundaram Auto Agencies Pvt Ltd", maskedAccountNumber: "XXXXXX9104", bankIfsc: "ICIC0000009", isDefault: false, isActive: true, simulatedVerification: "SIMULATED_VERIFIED", createdAt: daysAgo(45) },
    { ...DEMO_META, id: "pay-003", providerCode: "RAZORPAYX_SIM", beneficiaryReference: "BENE_SIM_KOVAI_03", accountHolderName: "Sundaram Auto Coimbatore Unit", maskedAccountNumber: "XXXXXX3318", bankIfsc: "SBIN0001044", isDefault: false, isActive: false, simulatedVerification: "PENDING_DEMO_CHECK", createdAt: daysAgo(18) },
  ];

  const gstRegistrations: GstRegistrationRecord[] = [
    { ...DEMO_META, id: "gst-001", gstin: "33AABCS1429B1Z5", gstinLastFour: "B1Z5", stateCode: "33", legalName: "Sundaram Auto Agencies Private Limited", effectiveFrom: "2024-04-01", simulatedStatus: "SIMULATED_VERIFIED", mappedBranchIds: ["br-001", "br-002"], createdAt: daysAgo(120) },
    { ...DEMO_META, id: "gst-002", gstin: "33AABCS1429B2Z4", gstinLastFour: "B2Z4", stateCode: "33", legalName: "Sundaram Auto Agencies (West Zone Division)", effectiveFrom: "2025-04-01", simulatedStatus: "SIMULATED_VERIFIED", mappedBranchIds: [], createdAt: daysAgo(60) },
    { ...DEMO_META, id: "gst-003", gstin: "29AABCS1429B1Z3", gstinLastFour: "B1Z3", stateCode: "29", legalName: "Sundaram Auto Agencies Karnataka Branch", effectiveFrom: "2026-04-01", simulatedStatus: "PENDING_DEMO_REVIEW", mappedBranchIds: [], createdAt: daysAgo(5) },
  ];

  const supportStatuses: SupportStatus[] = [
    "WAITING_FOR_SELLER", "OPEN", "WAITING_FOR_SUPPORT", "OPEN", "RESOLVED",
    "WAITING_FOR_SUPPORT", "WAITING_FOR_SELLER", "RESOLVED", "CLOSED", "OPEN",
  ];
  const supportCategories: SupportConversationRecord["category"][] = [
    "Orders & Fulfilment", "Catalogue & Offers", "Settlements & GST", "Account & Branches",
  ];
  const supportConversations: SupportConversationRecord[] = supportStatuses.map((status, idx) => ({
    ...DEMO_META,
    id: padId("sup", idx + 1),
    ticketNumber: `TKT-DEMO-${901 + idx}`,
    category: supportCategories[idx % supportCategories.length],
    subject: [
      "Clarification on workshop return inspection window",
      "OEM cross-reference update for Bosch ceramic brake pad",
      "Simulated settlement UTR reconciliation query",
      "Adding holiday schedule for Ambattur hub",
      "Bulk fitment compatibility tag request",
      "Pickup slot delay on heavy radiator package",
      "GST branch mapping confirmation for Coimbatore warehouse",
      "Promotional offer review feedback",
      "Staff member branch permission inquiry",
      "Packaging dimension guideline for bumpers",
    ][idx],
    branchId: idx % 2 === 0 ? "br-001" : "br-002",
    status,
    unreadBySeller: status === "WAITING_FOR_SELLER",
    draftReply: idx === 0 ? "Sharing our bench-inspection photos from the counter." : "",
    messages: [
      {
        id: `msg-${idx}-1`,
        sender: "SELLER",
        senderName: "Raghavan Sundaram (Demo)",
        content: "Hello Partlane team, sharing details for this simulated seller support ticket.",
        attachments: idx % 3 === 0 ? [{ id: `att-${idx}-1`, originalName: `demo-challan-${idx + 1}.pdf`, mimeType: "application/pdf", sizeBytes: 184320, simulatedStatus: "SIMULATED_ATTACHED" }] : [],
        createdAt: daysAgo(idx + 2, 4),
      },
      {
        id: `msg-${idx}-2`,
        sender: "PARTLANE_SUPPORT_SIM",
        senderName: "Partlane Seller Desk (Simulated)",
        content: "Thank you — this is a simulated support response in mock development mode.",
        attachments: [],
        createdAt: daysAgo(idx + 1, 2),
      },
    ],
    updatedAt: daysAgo(idx + 1),
  }));

  const notifCategories: NotificationCategory[] = ["TRANSACTIONAL", "SECURITY", "SUPPORT", "SYSTEM", "MARKETING"];
  const notifications: NotificationRecord[] = Array.from({ length: notificationTotal }, (_, idx) => {
    const category = notifCategories[idx % notifCategories.length];
    const unread = idx < 10;
    return {
      ...DEMO_META,
      id: padId("ntf", idx + 1),
      category,
      title: [
        `New paid demo order ${orders[idx % orders.length].orderNumber}`,
        "Simulated seller login verified from Web preview",
        `Support reply on ${supportConversations[idx % supportConversations.length].ticketNumber}`,
        `Low stock alert on ${products[idx % products.length].sku}`,
        "Weekend workshop spare demand digest (demo)",
      ][idx % 5],
      body: "Development notification generated from shared mock marketplace records.",
      readAt: unread ? null : daysAgo(idx % 9),
      createdAt: daysAgo(idx % 14, idx % 8),
    };
  });

  const channels: NotificationChannel[] = ["IN_APP", "EMAIL", "SMS", "PUSH"];
  const notificationPreferences: NotificationPreferenceRecord[] = channels.flatMap((channel) =>
    notifCategories.map((category) => ({
      channel,
      category,
      enabled: channel === "PUSH" ? false : category !== "MARKETING",
    }))
  );

  const reviews: ReviewRecord[] = Array.from({ length: 8 }, (_, idx) => ({
    ...DEMO_META,
    id: padId("rev", idx + 1),
    orderNumber: orders[idx].orderNumber,
    productName: products[idx].name,
    rating: idx % 4 === 3 ? 4 : 5,
    reviewerName: WORKSHOPS[idx % WORKSHOPS.length][1],
    body: "Genuine fitment and prompt counter dispatch (simulated buyer feedback).",
    verifiedPurchase: true,
    createdAt: daysAgo(idx * 2 + 1),
  }));

  const sessions: SellerSessionRecord[] = [
    { ...DEMO_META, id: "ses-001", deviceName: "Expo Web Seller Console", platform: "WEB", locationLabel: "Chennai, IN (Current Demo Session)", isCurrent: true, lastUsedAt: daysAgo(0), expiresAt: daysAhead(14) },
    { ...DEMO_META, id: "ses-002", deviceName: "Counter Android Scanner", platform: "ANDROID", locationLabel: "Anna Salai Counter (Simulated)", isCurrent: false, lastUsedAt: daysAgo(1, 5), expiresAt: daysAhead(10) },
    { ...DEMO_META, id: "ses-003", deviceName: "Warehouse iPad Dispatch", platform: "IOS", locationLabel: "Ambattur Hub (Simulated)", isCurrent: false, lastUsedAt: daysAgo(3, 2), expiresAt: daysAhead(7) },
  ];

  const profile: SellerProfileRecord = {
    ...DEMO_META,
    sellerId: "11111111-2222-4333-8444-555555555555",
    sellerCode: "SLR-MAA-0108",
    businessName: "Sundaram Auto Agencies",
    displayName: "Sundaram Auto Parts (Demo)",
    legalType: "PRIVATE_LIMITED",
    legalBusinessName: "Sundaram Auto Agencies Private Limited",
    businessEmail: "ops.demo@sundaramauto.example",
    businessPhone: "9840123400",
    websiteUrl: "https://sundaramauto.example.com",
    gstDeclaration: "REGISTERED",
    simulatedKycStatus: "SIMULATED_APPROVED",
    status: "APPROVED",
  };

  const onboarding: OnboardingDraftState = {
    ...DEMO_META,
    applicationId: "app-demo-2026-001",
    status: "DRAFT",
    businessName: "Kaveri Genuine Spares",
    displayName: "Kaveri Auto Spares (Demo Applicant)",
    legalBusinessName: "Kaveri Genuine Spares LLP",
    legalType: "LIMITED_LIABILITY_PARTNERSHIP",
    businessEmail: "apply.demo@kaverispares.example",
    businessPhone: "9840987654",
    websiteUrl: "https://kaverispares.example.com",
    businessLineCodes: ["PASSENGER_CAR_PARTS", "TWO_WHEELER_PARTS"],
    gstDeclaration: "REGISTERED",
    gstin: "33AABFK9821C1Z2",
    addressLine1: "74 GST Road, Chromepet",
    locality: "Chromepet",
    city: "Chennai",
    state: "Tamil Nadu",
    postalCode: "600044",
    beneficiaryReference: "BENE_DEMO_KAVERI_01",
    accountHolderName: "Kaveri Genuine Spares LLP",
    maskedAccountNumber: "XXXXXX7720",
    bankIfsc: "HDFC0000240",
    kycDocuments: [
      { requirementId: "kyc-req-1", code: "BUSINESS_PAN", name: "Business PAN Card", required: true, status: "SIMULATED_UPLOADED", fileName: "demo-pan-card.pdf", uploadedAt: daysAgo(2) },
      { requirementId: "kyc-req-2", code: "GST_CERTIFICATE", name: "GST Registration Certificate", required: true, status: "SIMULATED_UPLOADED", fileName: "demo-gst-reg.pdf", uploadedAt: daysAgo(2) },
      { requirementId: "kyc-req-3", code: "SHOP_ESTABLISHMENT", name: "Shop & Establishment License", required: true, status: "MISSING" },
      { requirementId: "kyc-req-4", code: "BRAND_AUTH_LETTER", name: "Authorized Distributor Letter (Optional)", required: false, status: "MISSING" },
    ],
    agreementViewed: true,
    agreementAccepted: false,
    agreementAcceptedAt: null,
    submittedAt: null,
  };

  return {
    businessLines: SEED_BUSINESS_LINES,
    categories,
    brands,
    products,
    offers,
    branches,
    inventory,
    movements,
    adjustmentRequests,
    staff,
    orders,
    shipments,
    returns,
    settlements,
    holds,
    payoutProfiles,
    gstRegistrations,
    supportConversations,
    notifications,
    notificationPreferences,
    reviews,
    sessions,
    profile,
    onboarding,
  };
}
