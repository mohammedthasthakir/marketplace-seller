import type { Branch } from "@/types/domain";

export const branches: Branch[] = [
  {
    id: "branch-pudhupet",
    shopId: "shop-chn-001",
    name: "Pudhupet",
    code: "PL-CHN-PD01",
    address: "12 General Patters Road, Pudhupet, Chennai 600002",
    phone: "+91 44 2852 4810",
    enabled: true,
    acceptingOrders: true,
    pickupAvailable: true,
  },
  {
    id: "branch-anna-salai",
    shopId: "shop-chn-001",
    name: "Anna Salai",
    code: "PL-CHN-AS02",
    address: "482 Anna Salai, Nandanam, Chennai 600035",
    phone: "+91 44 2433 8210",
    enabled: true,
    acceptingOrders: true,
    pickupAvailable: true,
  },
  {
    id: "branch-guindy",
    shopId: "shop-chn-001",
    name: "Guindy",
    code: "PL-CHN-GD03",
    address: "SIDCO Industrial Estate, Guindy, Chennai 600032",
    phone: "+91 44 2250 3120",
    enabled: true,
    acceptingOrders: true,
    pickupAvailable: true,
  },
];
